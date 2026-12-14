/* Motion Studio. Geometry, lights and product artwork are generated locally. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2, PI = Math.PI;
  const {sin, cos, sqrt, abs, pow, min, max, round, exp, hypot} = Math;
  const clamp = (x, a=0, b=1) => min(b,max(a,x));
  const mix = (x,y,t) => x + (y-x)*t;
  function smooth(a,b,t) {const u=clamp((t-a)/(b-a)); return u*u*(3-2*u)}
  function between(a,b,u) {return [mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]}
  function length(v) {return hypot(v[0],v[1],v[2])||1}
  function unit(v) {const s=1/length(v); return [v[0]*s,v[1]*s,v[2]*s]}
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const point = (a,b,t) => [a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
  const colorCache = {};
  function rgb(c) {
    if(Array.isArray(c)) return c;
    return colorCache[c] || (colorCache[c]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
  }
  function transform(x,y,z,s,rx,ry,rz) {
    const a=cos(rx), b=sin(rx), c=cos(ry), d=sin(ry), e=cos(rz), f=sin(rz);
    return (i,j,k) => {
      const u=j*a-k*b, v=j*b+k*a, w=i*c+v*d;
      return [x+s*(w*e-u*f),y+s*(w*f+u*e),z+s*(v*c-i*d)];
    };
  }
  const opts = new URLSearchParams(location.search);
  const motionOff = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root=document.body;
  let stage=$('stage'), backdrop=$('backdrop'), paper=backdrop.getContext('2d');
  let renderer, size, mode, flavor=0, switchTime=-1, switchAction=null, current=0, target=0;
  let pause=motionOff.matches||opts.get('paused')==='1';
  let time=0, lastTime=0, request=0, enterTime=-2, reverse=false, goalX=0,goalY=0,mx=0,my=0;
  let seed=54733;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tastes=[
    {id:'orange',title:'Апельсин',base:'#1339d9',dark:'#08178e',sun:'#ffbb08',peel:'#ff6411',pit:'#f87b0e',ink:'#152681',wash:'#ffde51'},
    {id:'lime',title:'Лайм',base:'#184bdf',dark:'#081ca9',sun:'#b6e820',peel:'#94d413',pit:'#79c326',ink:'#12329f',wash:'#e2ff54'},
    {id:'pink',title:'Грейпфрут',base:'#f1337c',dark:'#991048',sun:'#ffb6b0',peel:'#ed3162',pit:'#ef2455',ink:'#481960',wash:'#ffcf8b'}
  ];
  const uniforms = {
    vs: [
      '#version 300 es',
      'precision highp float;',
      'layout(location=0) in vec3 p;',
      'layout(location=1) in vec3 n;',
      'layout(location=2) in vec3 ink;',
      'layout(location=3) in vec2 st;',
      'layout(location=4) in float gloss;',
      'uniform vec4 view;',
      'out vec3 localPos, normal, tint;',
      'out vec2 uv; out float metal;',
      'void main(){',
      'float q=1.0-p.z/2800.;',
      'gl_Position=vec4(p.xy*view.xy+q*view.zw,-p.z/1700.,q);',
      'normal=n; localPos=p; tint=ink; uv=st; metal=gloss;',
      '}'
    ].join('\n'),
    fs: [
      '#version 300 es',
      'precision highp float;',
      'in vec3 localPos, normal, tint; in vec2 uv; in float metal;',
      'uniform sampler2D decal; uniform bool paint; uniform float clock;',
      'out vec4 frag;',
      'float bell(float v, float w){return exp(-v*v*w);}',
      'void main(){',
      'vec4 surface=paint ? texture(decal,uv) : vec4(1.);',
      'if(surface.a<.42) discard;',
      'vec3 base=surface.rgb*tint;',
      'vec3 V=normalize(vec3(0.,0.,2800.)-localPos);',
      'vec3 N=normalize(normal+vec3(0.,0.,.00001));',
      'bool under=dot(N,V)<0.; if(under) N=-N;',
      'if(metal>1.5 && !under) base=vec3(.113,.122,.153);',
      'float m=min(metal,1.);',
      'vec3 L=normalize(vec3(-.44,-.58,.80));',
      'vec3 R=reflect(-V,N);',
      'float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.8);',
      'float diffuse=max(dot(L,N),0.);',
      'float strip=bell(R.x+.59+R.y*.16+.14*sin(clock*.9),140.);',
      'float edge=bell(R.x-.77+R.y*.11,440.);',
      'float box=bell(R.y+.41+.08*sin(clock*.7)+R.x*.26,25.);',
      'float floorLight=bell(R.y-.55+R.x*.23,50.);',
      'float shade=.63+.42*diffuse;',
      'vec3 plastic=base*shade+vec3(.17*strip+.05*box+.25*edge+.09*fresnel);',
      'float grad=.26+.3*diffuse+.64*box+.45*floorLight+.15*R.z;',
      'vec3 polished=base*grad + vec3(1.,.92,.81)*(.69*strip+.39*edge+.15*box+.045*floorLight);',
      'polished+=vec3(.87,.94,1.)*(.44*fresnel+bell(R.y+.72-R.x*.27,520.)*.38);',
      'frag=vec4(mix(plastic,polished,m),1.);',
      '}'
    ].join('\n')
  };
  /* One index buffer, one packed stream per frame. Equal materials share a draw. */
  function hardware(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
    if(!gl) return null;
    const compile=(type,source)=>{
      const s=gl.createShader(type);
      gl.shaderSource(s,source); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,uniforms.vs));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,uniforms.fs));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const vertexBuffer=gl.createBuffer(), indexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    [3,3,3,2,1].forEach((len,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,len,gl.FLOAT,false,48,[0,12,24,36,44][i]);
    });
    const view=gl.getUniformLocation(program,'view'), clock=gl.getUniformLocation(program,'clock'), paint=gl.getUniformLocation(program,'paint');
    const images=new WeakMap();
    let data=new Float32Array(12*42000), indices=new Uint32Array(200000), vertexCount=0, count=0, batches=[];
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,gl.DYNAMIC_DRAW);
    function map(image) {
      if(!images.has(image)) {
        const handle=gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D,handle);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        images.set(image,handle);
      }
      return images.get(image);
    }
    const white=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,white);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    return {
      soft:false,
      begin() {
        vertexCount=count=0;
        batches=[];
        const {w,h,x,y,k}=size;
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform4f(view,2*k/w,-2*k/h,2*x/w-1,1-2*y/h);
        gl.uniform1f(clock,time);
      },
      mesh(n,m,pts,colors,metal,photo) {
        if((vertexCount+pts.length)*12>data.length) {
          const large=new Float32Array(data.length*2+pts.length*12);large.set(data);data=large;
          gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
        }
        if(count+n*m*6>indices.length) {
          const large=new Uint32Array(indices.length*2+n*m*6);large.set(indices);indices=large;
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices.byteLength,gl.DYNAMIC_DRAW);
        }
        const start=vertexCount;
        const batch=batches[batches.length-1];
        if(!batch||batch.photo!==photo) batches.push({photo,offset:count});
        let i=vertexCount*12;
        for(let v=0;v<=m;v++) for(let u=0;u<=n;u++){
          const a=v*(n+1)+u,p=pts[a],c=colors[a];
          const left=pts[u?a-1:a],right=pts[u<n?a+1:a];
          const top=pts[v?a-n-1:a],bottom=pts[v<m?a+n+1:a];
          const dx=right[0]-left[0],dy=right[1]-left[1],dz=right[2]-left[2];
          const xx=bottom[0]-top[0],xy=bottom[1]-top[1],xz=bottom[2]-top[2];
          const nx=dy*xz-dz*xy,ny=dz*xx-dx*xz,nz=dx*xy-dy*xx;
          const normalLength=sqrt(nx*nx+ny*ny+nz*nz)||1;
          data[i++]=p[0];data[i++]=p[1];data[i++]=p[2];
          data[i++]=nx/normalLength;data[i++]=ny/normalLength;data[i++]=nz/normalLength;
          data[i++]=c[0];data[i++]=c[1];data[i++]=c[2];
          data[i++]=p[3]??u/n;data[i++]=p[4]??v/m;data[i++]=metal;
          if(u<n&&v<m) {
            const j=a+start;
            indices[count++]=j;indices[count++]=j+1;indices[count++]=j+n+1;
            indices[count++]=j+1;indices[count++]=j+n+2;indices[count++]=j+n+1;
          }
        }
        vertexCount+=pts.length;
      },
      end() {
        gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,vertexCount*12);
        gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,indices,0,count);
        for(let i=0;i<batches.length;i++){
          const b=batches[i],to=batches[i+1]?.offset??count;
          gl.bindTexture(gl.TEXTURE_2D,b.photo?map(b.photo):white);
          gl.uniform1i(paint,b.photo?1:0);
          gl.drawElements(gl.TRIANGLES,to-b.offset,gl.UNSIGNED_INT,b.offset*4);
        }
      }
    };
  }
  /* The fallback paints the same folded surfaces with a small software Z queue. */
  function software(canvas) {
    const ctx=canvas.getContext('2d');
    const faces=[];
    const bell=(v,w)=>exp(-v*v*w);
    function shade(N,c,metal) {
      const reverse=N[2]<0;
      const x=reverse?-N[0]:N[0], y=reverse?-N[1]:N[1], z=abs(N[2]);
      if(metal>1.5&&!reverse) c=rgb('#1d1f27');
      const m=min(metal,1),X=2*z*x,Y=2*z*y;
      const strip=bell(X+.59+Y*.16+.14*sin(time*.9),140);
      const edge=bell(X-.77+Y*.11,440);
      const box=bell(Y+.41+.08*sin(time*.7)+X*.26,25);
      const floor=bell(Y-.55+X*.23,50);
      const light=max(0,-.4*x-.55*y+.73*z);
      const g=mix(.63+.42*light,.26+.3*light+.64*box+.45*floor+.15*(2*z*z-1),m);
      const k=mix(.17*strip+.05*box+.25*edge,.69*strip+.39*edge+.15*box+.045*floor+.36*bell(Y+.72-X*.27,520),m)+(.09+.33*m)*pow(1-z,3.8);
      return 'rgb('+[0,1,2].map(j=>round(255*clamp(c[j]*g+k*(1-j*.07)))).join(',')+')';
    }
    const project=p=>[p[0]/(1-p[2]/2800),p[1]/(1-p[2]/2800),p[2],p[3],p[4]];
    return {
      soft:true,
      begin() {
        faces.length=0;
        ctx.resetTransform();
        ctx.clearRect(0,0,canvas.width,canvas.height);
      },
      mesh(n,m,raw,c,metal,photo) {
        const pts=raw.map(project);
        for(let v=0;v<m;v++)for(let u=0;u<n;u++) {
          const i=v*(n+1)+u, a=pts[i],b=pts[i+1],d=pts[i+n+1],e=pts[i+n+2];
          const z=(a[2]+b[2]+e[2]+d[2])*.25+(photo===art.reel?96:0);
          if(photo) {
            faces.push({z,a,b,d,e,photo,u:a[3]??u/n,v:a[4]??v/m,s:b[3]??(u+1)/n,t:d[4]??(v+1)/m});
          } else {
            const N=unit(cross(sub(raw[i+1],raw[i]),sub(raw[i+n+1],raw[i])));
            const color=shade(N,c[i],metal);
            const face={z,a,b,d,e,color};
            // Blend adjacent reflection samples along the copper strip.
            if(metal===2&&u>0) {
              const previous=faces[faces.length-1];
              previous.to=color;
            }
            faces.push(face);
          }
        }
      },
      end() {
        const {k,x,y,dpr}=size;
        ctx.setTransform(k*dpr,0,0,k*dpr,x*dpr,y*dpr);
        ctx.lineJoin='round';
        ctx.lineWidth=.85/(k*dpr);
        faces.sort((a,b)=>a.z-b.z);
        for(const f of faces) {
          const {a,b,d,e,photo}=f;
          if(photo) {
            const w=photo.width,h=photo.height;
            const dx=(b[0]-a[0]+e[0]-d[0])*.5,dy=(b[1]-a[1]+e[1]-d[1])*.5;
            const xx=(d[0]-a[0]+e[0]-b[0])*.5,xy=(d[1]-a[1]+e[1]-b[1])*.5;
            const sw=(f.s-f.u)*w,sh=(f.t-f.v)*h;
            const ex=1.6/max(3,hypot(dx,dy)*k*dpr),ey=1.6/max(3,hypot(xx,xy)*k*dpr);
            if(sw<=0||sh<=0) continue;
            ctx.save();
            ctx.transform(dx,dy,xx,xy,(a[0]+b[0]+d[0]+e[0])*.25,(a[1]+b[1]+d[1]+e[1])*.25);
            ctx.drawImage(photo,f.u*w,f.v*h,sw,sh,-.5-ex*.5,-.5-ey*.5,1+ex,1+ey);
            ctx.restore();
          } else {
            ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(e[0],e[1]);ctx.lineTo(d[0],d[1]);ctx.closePath();
            let ink=f.color;
            if(f.to&&f.to!==ink) {
              const g=ctx.createLinearGradient((a[0]+d[0])*.5,(a[1]+d[1])*.5,(b[0]+e[0])*.5,(b[1]+e[1])*.5);
              g.addColorStop(0,ink);g.addColorStop(1,f.to);ink=g;
            }
            ctx.strokeStyle=ctx.fillStyle=ink;ctx.fill();ctx.stroke();
          }
        }
      }
    };
  }
  const mesh=(n,m,fn,tint='#ffffff',metal=0,photo=null)=>{
    const points=[], colors=[], fixed=typeof tint!=='function'?rgb(tint):null;
    for(let v=0;v<=m;v++)for(let u=0;u<=n;u++) {
      const i=u/n,j=v/m;
      points.push(fn(i,j));
      colors.push(fixed||rgb(tint(i,j)));
    }
    renderer.mesh(n,m,points,colors,metal,photo);
  };
  function tile(w,h,paint) {
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    const p=c.getContext('2d');
    paint(p,w,h);
    return c;
  }
  function gradient(p,x,y,x1,y1,inks) {
    const g=p.createLinearGradient(x,y,x1,y1);
    inks.forEach((v,i)=>g.addColorStop(i/(inks.length-1),v));
    return g;
  }
  function rect(p,x,y,w,h,r,fill,stroke,line=1) {
    p.beginPath();p.roundRect(x,y,w,h,r);
    if(fill){p.fillStyle=fill;p.fill()}
    if(stroke){p.lineWidth=line;p.strokeStyle=stroke;p.stroke()}
  }
  function disc(p,x,y,r,fill,stroke,w=1) {
    p.beginPath();p.arc(x,y,r,0,TAU);
    if(fill){p.fillStyle=fill;p.fill()}
    if(stroke){p.lineWidth=w;p.strokeStyle=stroke;p.stroke()}
  }
  const text=(p,str,x,y,px,fill,align='left',font='Arial, Helvetica, "DejaVu Sans", sans-serif',weight='900')=>{
    p.font=weight+' '+px+'px '+font;
    p.textAlign=align;p.fillStyle=fill;p.fillText(str,x,y);
  };
  const steel=(p,x,y,w,h)=>gradient(p,x,y,x+w,y+h,['#403c3d','#dedad5','#ffffff','#8a847b','#372e28','#dfdbce','#595656']);
  function cassetteFace() {
    return tile(1600,1000,p=>{
      p.scale(2,2);
      const cream='#fff5da', red='#d51b09';
      const shell=gradient(p,0,0,800,540,['#ff623c','#ec3218','#ee2e11','#c81808','#a61509']);
      rect(p,0,0,800,500,24,shell);
      rect(p,3,3,794,494,21,null,'#ffb998',2);
      rect(p,9,10,783,484,16,null,'#8e160d',2);
      rect(p,12,13,778,477,14,null,'#ff754f',1.8);
      for(let i=0;i<60;i++){
        rect(p,45,63+i*5,711,1.2,0,'#770d051e');
        rect(p,45,64+i*5,711,1,0,'#ffc69c16');
      }
      rect(p,61,44,678,306,17,'#941707','#f1663e',4);
      rect(p,64,47,673,300,15,gradient(p,45,66,699,344,['#d92914','#ff4521','#d11e08','#cb1808']));
      for(let i=0;i<56;i++) {
        const c=i%4===0?'#41080450':'#ffb09230';
        rect(p,71,77+i*4.64,658,1,0,c);
      }
      rect(p,76,58,648,279,9,gradient(p,90,58,720,330,['#ed361c','#e52f14','#cd1d0d']));
      text(p,'A',91,131,82,cream);
      text(p,'60',709,130,79,cream,'right');
      p.save(); p.transform(1,0,-.35,1,0,0);
      for(let i=0;i<34;i++) rect(p,257+i*10.4,74,6.6,50,0,cream);
      p.restore();
      text(p,'SIDE',162,94,12,'#47150a');
      p.beginPath();p.moveTo(163,102);p.lineTo(175,110);p.lineTo(163,118);
      p.moveTo(177,102);p.lineTo(189,110);p.lineTo(177,118);p.fill();
      rect(p,94,142,609,182,91,'#901400','#ff9273',2);
      rect(p,97,145,603,175,89,'#181310','#470e0b',2);
      rect(p,101,149,596,166,83,gradient(p,160,141,652,343,['#17151c','#322a33','#14141b','#28202a','#0d0b10']));
      rect(p,109,155,580,154,77,null,'#5b4953',1.6);
      for(const x of [234,566]) {
        disc(p,x,232,76,'#130e11','#080507',4);
        for(let i=0;i<17;i++)disc(p,x,232,44+i*1.72,null,i%3?'#3d2923':'#85563d',.87);
        disc(p,x,232,52,'#120d10','#926a4c',1.5);
        for(const y of [168,296]) rect(p,x-2,y-3,4,10,1,cream);
      }
      rect(p,314,191,172,80,10,'#09090e','#655b5d',1);
      rect(p,317,195,166,73,9,gradient(p,320,192,485,271,['#53454b','#887a77','#6e605e','#3d3034']));
      for(let i=0;i<39;i++) {
        const x=325+i*3.94;
        rect(p,x,199,1,i%5?7:14,0,'#fff5df99');
        rect(p,x,262,1,i%5?-3:-9,0,'#fff5df88');
      }
      text(p,'100    50     0',400,240,15,'#2c1e19','center','monospace','700');
      const gloss=p.createLinearGradient(360,138,402,319);
      gloss.addColorStop(0,'#ffffff14');gloss.addColorStop(.63,'#ffffff00');gloss.addColorStop(1,'#ffffff0d');
      rect(p,107,150,584,163,81,gloss);
      for(let i=0;i<9;i++) {
        rect(p,16,134+i*22,29,6,3,'#9b1308');rect(p,16,136+i*22,28,5,3,'#fd4325');
        rect(p,755,134+i*22,29,6,3,'#941003');rect(p,755,136+i*22,28,5,3,'#eb351d');
      }
      const slope=(dx,dy,color,width)=>{
        p.save();p.translate(dx,dy);p.beginPath();p.moveTo(104,497);
        p.lineTo(142,391);p.quadraticCurveTo(145,382,156,382);p.lineTo(645,382);
        p.quadraticCurveTo(655,382,658,391);p.lineTo(696,497);
        p.strokeStyle=color;p.lineWidth=width;p.stroke();p.restore();
      };
      slope(0,-3,'#781405',6);slope(2,1,'#ff8463',3);
      for(let j=0;j<20;j++)rect(p,266,404+j*3,268,1.1,0,j%2?'#71060467':'#ff836665');
      for(const x of [170,630]){disc(p,x,454,22,'#700800','#ff7054',2);disc(p,x,454,18,'#111016',steel(p,x-22,438,44,25),4)}
      for(const x of [224,576]){rect(p,x-13,439,26,32,8,'#160d0a','#890800',6);rect(p,x-12,439,24,32,8,null,'#ffa17b',1.5)}
      for(const [x,y,a] of [[34,35,.44],[766,35,-1.02],[34,466,1.5],[766,466,.86],[400,358,-.6]]) {
        disc(p,x,y,15,'#841000','#ff8e72',2);
        disc(p,x,y,11.8,steel(p,x-9,y-12,23,26),'#260d04',1.1);
        p.save();p.translate(x,y);p.rotate(a);
        rect(p,-2,-9,4,18,1,'#271b14');rect(p,-8,-2,16,4,1,'#271b14');p.restore();
      }
      text(p,'TYPE I   /   NORMAL POSITION',71,373,13,'#660c08','left','monospace');
      text(p,'STEREO   120 μs',730,373,13,'#5d0700','right','monospace');
      rect(p,36,490,728,8,2,'#940f06');
      const light=gradient(p,0,0,497,426,['#fff4d51a','#fff9da08','#fff9da00','#ffffff06','#ffffff00']);
      rect(p,10,10,780,480,12,light);
      for(let i=0;i<42000;i++){
        p.fillStyle=i%2?'#ffffff10':'#2b000013';
        p.fillRect(20+rand()*760,15+rand()*470,rand()*1.7,.58);
      }
    });
  }
  function reelFace() {
    return tile(272,272,p=>{
      p.translate(136,136);
      disc(p,0,0,135,'#482b20','#1a1011',2);
      disc(p,0,0,128,steel(p,-96,-120,186,219),'#000',2);
      disc(p,0,0,120,'#fff1c8','#6c5744',4);
      disc(p,0,0,104,'#dec698','#b09f7c',2);
      disc(p,0,0,92,'#100d11','#5e4133',8);
      for(let i=0;i<6;i++) {
        p.rotate(TAU/6);
        rect(p,-18,-101,36,43,3,'#b39975');
        rect(p,-17,-100,33,38,3,'#fff1cf');
        rect(p,-2,100,4,18,1,'#ad9975');
      }
      disc(p,0,0,109,null,'#fffdeb',2);
    });
  }
  const fruit=(s)=>tile(640,640,p=>{
    p.translate(320,320);
    disc(p,0,0,317,s.peel,'#ffefd2',3);
    disc(p,0,0,302,'#ffefc1','#ffbc39',3);
    const n=10;
    for(let i=0;i<n;i++) {
      p.rotate(TAU/n);
      const edge=PI/n-.018;
      p.beginPath();p.moveTo(20,0);p.arc(0,0,282,-edge,edge);p.closePath();
      p.fillStyle=gradient(p,35,-55,283,20,[s.wash,s.peel,s.pit,s.peel]);p.fill();
      p.strokeStyle='#fffbcc';p.lineWidth=4;p.stroke();
      p.save();p.clip();
      for(let j=0;j<400;j++) {
        const a=(rand()-.5)*.62,r=24+sqrt(rand())*251;
        p.save();p.rotate(a);
        p.beginPath();p.ellipse(r,0,3+rand()*15,1+rand()*4,rand()*.45,0,TAU);
        p.fillStyle=j%3?'#fffdc138':'#86211021';p.fill();p.restore();
      }
      p.restore();
    }
    disc(p,0,0,19,'#ffebc4');
    for(let i=0;i<700;i++) {
      const a=rand()*TAU,r=304+rand()*10;
      disc(p,cos(a)*r,sin(a)*r,rand()*2.2,i%2?'#ffedb961':'#52140543');
    }
    const sheen=p.createRadialGradient(-114,-125,5,-114,-125,443);
    sheen.addColorStop(0,'#fff5c543');sheen.addColorStop(.4,'#ffffff00');sheen.addColorStop(1,'#72260016');
    disc(p,0,0,314,sheen);
  });
  function sodaSkin(s,slice) {
    return tile(1856,1024,(p,w,h)=>{
      const x=w/2;
      p.fillStyle=gradient(p,0,0,0,h,[s.peel,s.wash,s.peel,s.peel]);
      p.fillRect(0,0,w,h);
      p.save();p.translate(x,600);
      for(let i=0;i<28;i++) {
        p.rotate(TAU/28);
        p.beginPath();p.moveTo(0,0);p.lineTo(900,0);p.lineTo(900,86);p.closePath();
        p.fillStyle='#fffcbb30';p.fill();
      }
      p.restore();
      for(let i=0;i<153;i++) {
        const xx=rand()*w, yy=rand()*h;
        disc(p,xx,yy,2+rand()*14,null,'#fff1ad80',2);
      }
      p.drawImage(slice,x-192,444,384,384);
      for(const angle of [-.8,-1.3]) {
        p.save();p.translate(x+60,494);p.rotate(angle);
        p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(50,-96,192,-19);p.quadraticCurveTo(116,66,0,0);
        p.fillStyle=gradient(p,126,-42,104,35,['#004e31','#60b52f','#13934b','#005235']);p.fill();p.restore();
      }
      text(p,'S P A R K L I N G',x,117,30,s.ink,'center');
      p.save();p.translate(x-6,383);p.rotate(-.16);p.transform(1,0,-.19,1,0,0);
      p.font='900 211px Arial, Helvetica, "DejaVu Sans", sans-serif';p.textAlign='center';
      p.scale(557/p.measureText('ZING').width,1.06);
      p.lineJoin='round';p.strokeStyle=s.ink;p.lineWidth=46;
      p.strokeText('ZING',4,19);p.strokeText('ZING',0,0);p.fillStyle='#fff9dc';p.fillText('ZING',0,0);p.restore();
      rect(p,x-202,821,404,76,36,s.ink);
      text(p,s.title.toUpperCase(),x,872,40,'#fffae8','center');
      text(p,'330 мл   /   0% САХАРА',x,956,25,s.ink,'center','monospace','800');
      for(let i=0;i<176;i++) {
        const dx=rand()*w,dy=rand()*h,r=2+pow(rand(),3)*18;
        if(abs(dx-x)<265&&dy>120&&dy<420)continue;
        const g=p.createRadialGradient(dx+2,dy+r*.5,0,dx,dy,r);
        g.addColorStop(0,'#fffcad55');g.addColorStop(.5,'#fffcad12');g.addColorStop(.94,'#54260f70');g.addColorStop(1,'#ffffff8e');
        disc(p,dx,dy,r,g);disc(p,dx-r*.36,dy-r*.42,r*.19,'#fffeeeea');
      }
      const gloss=gradient(p,x-495,0,x+495,0,['#220f3950','#ffffff00','#fffee83a','#ffffff00','#ffffff10','#ffffff00','#34001e41']);
      p.fillStyle=gloss;p.fillRect(0,0,w,h);
    });
  }
  function lidFace() {
    return tile(512,512,p=>{
      p.translate(256,256);
      disc(p,0,0,255,steel(p,-203,-196,404,384));
      disc(p,0,0,238,'#514f57','#f4f3ec',5);
      disc(p,0,0,228,steel(p,-120,-230,259,467));
      disc(p,0,0,202,'#c7c4c6','#777880',4);
      rect(p,-96,6,192,161,75,'#1b1715','#717078',10);
      rect(p,-57,-150,114,208,42,steel(p,-36,-179,50,239),'#73747d',7);
      rect(p,-40,-121,80,64,22,'#7c7c8b','#e6e3db',3);
      disc(p,0,-18,20,steel(p,-20,-28,43,32),'#827f7c',3);
    });
  }
  const art={};
  function getArt(key,fn) {
    if(!art[key]) art[key]=fn();
    return art[key];
  }
  function billboard(T,x,y,z,w,h,spin,texture,gloss=0,grid=1) {
    const n=renderer.soft?grid:2;
    mesh(n,n,(u,v)=>{
      const dx=(u-.5)*w,dy=(v-.5)*h;
      return T(x+dx*cos(spin)-dy*sin(spin),y+dx*sin(spin)+dy*cos(spin),z);
    },'#ffffff',gloss,texture);
  }
  function cassette(T) {
    const bevel=[[-40,-5],[-37,0],[-30,0],[-27,-2],[27,-2],[30,0],[36,0],[40,-3]];
    const shades=['#751309','#ae1706','#8c0c06','#67130f','#a71c08','#ef4625','#f4421b','#fc5b2b'];
    mesh(48,7,(u,v)=>{
      const seg=min(3,Math.floor(u*4)),f=clamp((u*4-seg)*2),a=(seg-1+f)*PI*.5;
      const [z,q]=bevel[round(7*v)];
      const left=seg===2||seg===3,high=seg===0||seg===3;
      let x=(left?-1:1)*376+cos(a)*(24+q),y=(high?-1:1)*226+sin(a)*(24+q);
      const t=clamp((4*u-seg-.5)*2);
      if(seg===0)y+=452*t;
      if(seg===1)x-=752*t;
      if(seg===2)y-=452*t;
      if(seg===3)x+=752*t;
      return T(x,y,z);
    },(_,v)=>shades[round(v*7)],.1);
    billboard(T,0,0,40,795,495,0,getArt('face',cassetteFace),.065,5);
    const reel=getArt('reel',reelFace);
    billboard(T,-165,-18,42,99,99,time*.97,reel,.14,1);
    billboard(T,165,-18,42,99,99,time*.97+.55,reel,.14,1);
  }
  function orb(T,x,y,z,rx,ry,rz,ink,metal=.8,tilt=0) {
    const a=cos(tilt),b=sin(tilt);
    mesh(renderer.soft?14:28,renderer.soft?6:14,(u,v)=>{
      const l=(u-.5)*TAU,t=(v-.5)*PI;
      const i=rx*sin(l)*cos(t),j=ry*sin(t);
      return T(x+i*a-j*b,y+i*b+j*a,z+rz*cos(t)*cos(l));
    },ink,metal);
  }
  /* The same sequence of rings runs through all four states.
     Each row keeps its arc position as the ribbon winding becomes the breast. */
  function spine(nodes,t) {
    const n=nodes.length-1, i=min(n-1,Math.floor(t*n)), f=t*n-i;
    const a=nodes[max(0,i-1)], b=nodes[i], c=nodes[i+1], d=nodes[min(n,i+2)];
    return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  }
  function braid(p,start,B) {
    const wave=smooth(.025,.236,p), coil=smooth(.295,.452,p), body=smooth(.47,.755,p);
    const points=renderer.soft?240:440;
    const path=[start,[start[0]+4,start[1]+62,start[2]+2],[135,336,80],[347,276,147],[486,109,66],[461,-32,-86],[349,-76,-48],[310,-8,2],[426,22,144],[506,-145,88]];
    const contour=[[-264,95,10],[-170,90,35],[-87,86,66],[5,68,85],[78,36,81],[129,-21,56],[186,-67,51],[241,-60,13]];
    const mid=[],span=[],ink=[];
    for(let i=0;i<=points;i++) {
      const t=i/points,q=pow(sin(PI*t),.75);
      const r=spine(path,t);
      r[1]+=18*sin(t*9-time*1.6)*q;
      r[2]+=20*cos(t*8-time*.82)*q;
      const a=TAU*(t*2.7-time*.22);
      const w=[-551+t*1102,176*sin(a)*(.6+.4*q)*(1-smooth(.242,.308,p)),75*cos(a)*(1-smooth(.242,.308,p))];
      const wound=TAU*(t*(10.3+2.7*body))+.4+(2.5*(1-body)+.19)*sin(time*.98);
      const rr=56+q*(90+50*sin(t*9-time*1.3));
      const spring=[-517+t*1034,sin(wound)*rr+20*cos(t*7),cos(wound)*rr];
      const s=spine(contour,t);
      const x=s[0]+sin(wound)*s[2]*.42,y=s[1]+sin(wound)*s[2],z=cos(wound)*s[2];
      const bird=B(x,y,z);
      const position=between(between(between(r,w,wave),spring,coil),bird,body);
      mid.push(between(start,position,smooth(0,.17,t)*(1-smooth(.19,.254,p))+smooth(.19,.254,p)));
      const turn=mix(t*9.6+.16+.75*sin(time*.85),TAU*1.8*t-.41*sin(time*.83),wave);
      const flat=smooth(.23,.31,p); const first=unit([sin(turn)*.28*(1-flat),mix(.97*cos(turn),1,flat),sin(turn)*(1-flat)]);
      const last=unit(between([1,sin(wound)*.22,cos(wound)*.22],unit(sub(B(1,-.38,.05),B(0,0,0))),body));
      span.push(unit(between(first,last,coil)));
      ink.push(mix(mix(12+28*smooth(.0,.48,t),46,wave),mix(31,21,body),coil));
    }
    const rows=[];
    for(let i=0;i<=points;i++){
      const tangent=unit(sub(mid[min(points,i+1)],mid[max(i-1,0)]));
      const normal=unit(cross(tangent,span[i]));
      const across=unit(cross(normal,tangent));
      rows.push([mid[i],across,normal,ink[i]]);
    }
    function strand(t,v) {
      const [m,across,normal,w]=rows[round(t*points)];
      return point(point(m,across,(2*v-1)*w),normal,w*.12*sin(PI*v));
    }
    const copper=(u,v)=>{
      const dark=sin(PI*(u*11-.2))>.1&&body>.2;
      if(v<.008||v>.992)return '#ffcf96';
      return dark?between(rgb('#ef7a36'),rgb('#28303e'),body):'#e68442';
    };
    mesh(points,renderer.soft?3:7,strand,copper,2);
    for(const edge of [0,.965])mesh(points,1,(t,v)=>strand(t,edge+v*.035),'#ffdfb6',.79);
  }
  function blade(B,h,tip,width,bend,hue,metal=.94,edge='#f6d2a0') {
    const dir=unit(sub(tip,h)),right=unit([-dir[1],dir[0],0]);
    const n=renderer.soft?12:22;
    const surface=(t,v)=>{
      const arc=max(0,sin(t*PI));
      const middle=between(h,tip,t);
      const billow=bend*arc*(.8+.35*t);
      const w=width*(.12*(1-t)+pow(arc,.73))*(.75+.43*t);
      const pos=point(middle,right,billow+(v*2-1)*w);
      return B(pos[0],pos[1],pos[2]+w*(sin(v*PI)*.57+.26*arc)+.1);
    };
    mesh(n,renderer.soft?4:8,surface,(u,v)=>{
      if(v===0)return edge;
      if(v===1)return '#281d18';
      if(v<.35)return between(rgb(hue),rgb('#eee6c9'),.18);
      return hue;
    },metal);
    if(width>10)mesh(n,1,(u,v)=>surface(u,v*.043),edge,.68);
  }
  function hummingbird(p,B) {
    const fan=smooth(.612,.835,p);
    if(fan<.003)return;
    const flash=smooth(.665,.79,p);
    const cycle=cos(TAU*.78*time);
    const inks=['#bf6f38','#263448','#343e52','#b56534','#38495c','#242331','#97502c','#253846','#2f3e53','#121e31','#bf6338','#16334b'];
    for(let side=0;side<2;side++) {
      const fore=side===1, pivot=fore?[-48,47,45]:[-16,29,-43];
      const n=fore?12:8;
      for(let j=0;j<n;j++) {
        const a=j/(n-1), lift=clamp(fan*1.36-a*.36);
        const flap=.66+.3*cycle+(fore?0:.1*sin(time*4.9));
        const theta=.19+a*1.29;
        const span=fore?371+96*sin(a*2.8):342+50*sin(a*2.5);
        const tip=[
          pivot[0]-span*sin(theta)*(fore?.99:.67)+(fore?-42:105),
          pivot[1]-span*cos(theta)*flap+(fore?0:-38)+a*(1-flap)*132,
          pivot[2]+(fore?1:-1)*span*(1-flap)*.8+(fore?1:-1)*j*4
        ];
        blade(B,pivot,between(pivot,tip,lift),lift*(fore?33:24),lift*(fore?50:34),inks[(j+side*2)%12]);
      }
    }
    const tail=[-149,114,4];
    for(let i=0;i<6;i++) {
      const tip=[-459+33*i,115+47*i,-15+i*8];
      blade(B,tail,between(tail,tip,fan),fan*19,fan*(27-6*i),inks[3+i]);
    }
    if(flash<.01)return;
    const orb3=(x,y,z,rx,ry,rz,h,m,tilt)=>orb(B,x,y,z,rx*flash,ry*flash,rz*flash,h,m,tilt);
    orb3(-1,60,1,152,71,68,'#232a3b',.8,-.25);
    orb3(81,11,0,120,56,52,'#dd5823',.93,-.7);
    orb3(174,-53,8,66,56,58,'#273749',.93,-.12);
    const root=[205,-58,11],needle=between(root,[536,-106,11],flash);
    blade(B,root,needle,9*flash,-9,'#29222b',.95);
    blade(B,[181,-38,55],between([181,-38,55],[309,-81,35],flash),6*flash,4,'#e1924c');
    for(let i=0;i<5;i++){
      const h=[186-i*10,-22-i*10,44+i*4];
      blade(B,h,between(h,[55-i*34,141-i*9,70-i*4],flash),flash*(13-i*.65),-17,inks[(i+2)%12]);
    }
    const e=smooth(.70,.784,p);
    if(e>0) {
      orb3(187,-64,58,18*e,18*e,9*e,'#ffb229',.39,0);
      orb3(187,-64,64,14*e,14*e,8*e,'#06070a',.02,0);
      orb3(183,-70,72,3.8*e,3.8*e,2,'#ffffff',0,0);
    }
  }
  function shadow(p,x,y,w,h,ink) {
    p.save();p.translate(x,y);p.scale(w,h);
    const grad=p.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,ink);grad.addColorStop(1,'#48200a00');
    disc(p,0,0,1,grad);p.restore();
  }
  function studio(p) {
    const T=transform(-54-1294*smooth(.015,.33,p),-46-76*smooth(0,.35,p)+sin(time*1.35)*9,
      -100*smooth(0,.31,p),1-.56*smooth(.035,.34,p),
      -.18+.055*sin(time*.8)+my*.22,.29+.078*sin(time*.63)+mx*.32,-.191+.032*cos(time*.92));
    const B=transform(11+mx*24,-7+10*sin(time*2.42)+my*10,0,.945,.08+my*.22,-.14+.09*sin(time*1.1)+mx*.31,-.027+.025*cos(time*1.5));
    const q=smooth(.13,.25,p);
    if(p<.34)cassette(T);
    braid(p,T(-9,248,-13),B);
    hummingbird(p,B);
    paper.save();
    paper.globalAlpha=1-.55*q;
    shadow(paper,-25,371,446,42,'#4e170c55');
    shadow(paper,39,367,313,22,'#46140831');
    paper.restore();
  }
  function lathe(T,profile,ink,gloss) {
    const n=profile.length-1;
    mesh(renderer.soft?38:80,n,(u,v)=>{
      const [y,r]=profile[round(v*n)],a=u*TAU;
      return T(sin(a)*r,y,cos(a)*r);
    },ink,gloss);
  }
  function drink(T,s,slice,spin) {
    const tin='#ced7e1';
    lathe(T,[[-331,131],[-330,137],[-326,139],[-319,138],[-316,132],[-313,129]],tin,.94);
    lathe(T,[[-316,129],[-309,132],[-296,146],[-285,158],[-272,161]],s.peel,.49);
    lathe(T,[[272,161],[287,159],[307,141],[311,139]],s.peel,.47);
    lathe(T,[[310,139],[316,141],[321,140],[326,135],[327,126]],tin,.98);
    const lid=getArt('lid',lidFace);
    billboard((i,j,k)=>T(i,-331-k,j),0,0,0,265,265,spin,lid,.57,1);
    billboard((i,j,k)=>T(i,327+k,j),0,0,0,257,257,spin,lid,.6,1);
    const skin=getArt('skin'+s.id,()=>sodaSkin(s,slice));
    mesh(renderer.soft?39:76,renderer.soft?5:3,(u,v)=>{
      const a=(u-.5)*3.94;
      const pos=T(sin(a)*161,544*v-272,cos(a)*161);
      pos.push(.5+(a-spin)/TAU,v);
      return pos;
    },'#ffffff',.24,skin);
  }
  const flakes=Array.from({length:34},()=>[rand(),rand(),rand(),rand()]);
  function pop() {
    const s=tastes[flavor], age=time-enterTime;
    const k=1-smooth(.03,.85,age);
    const wobble=sin(time*1.72);
    const T=transform(mx*19,12*wobble+my*18,16,1+.08*k,-.255+cos(time*.75)*.06+my*.135,.055*mx,-.218+.075*sin(time*.95)+.47*k);
    const slice=getArt('fruit'+s.id,()=>fruit(s));
    const {w,h,x,y,k:scale}=size;
    const half=w/scale,top=h/scale;
    paper.save();
    const g=paper.createRadialGradient(0,-95,5,0,0,max(half*.56,top*.63));
    g.addColorStop(0,s.base);g.addColorStop(1,s.dark);
    paper.fillStyle=g;paper.fillRect(-x/scale,-y/scale,half,top);
    const sun=297+7*wobble+135*k;
    paper.save();
    paper.rotate(-.08*time-.75*k);
    for(let i=0;i<20;i++) {
      paper.rotate(TAU/20);
      paper.beginPath();paper.moveTo(0,0);paper.lineTo(1700,0);paper.lineTo(1700,157);paper.closePath();
      paper.fillStyle='rgba(255,255,255,'+(.037+.16*k)+')';paper.fill();
    }
    disc(paper,0,0,sun,s.sun);
    disc(paper,0,0,sun+26,null,'#fffada',2);
    for(let i=0;i<32;i++) {
      paper.rotate(TAU/32);
      rect(paper,sun+36,-2,i%4===0?43:12,4,2,i%2?s.sun:'#fffad9');
    }
    paper.restore();
    for(const [a,b,c,d] of flakes) {
      const t=a*TAU+time*(.05+b*.07),r=310+238*c;
      const x=cos(t)*r,y=sin(t)*r*.76;
      const rr=2+d*d*7;
      disc(paper,x,y,rr,'#ffffff25','#fff8dcac',1.8);
      disc(paper,x-rr*.23,y-rr*.36,rr*.23,'#fff9e9');
    }
    shadow(paper,0,371,288,39,'#0005449f');
    paper.restore();
    for(let i=0;i<3;i++) {
      const a=[3.78,.53,2.52][i]+sin(time*.61+i)*.136;
      const d=(i===2?422:451)-k*75;
      const xyz=[cos(a)*d,sin(a)*d*.7,i===0?94:i===1?211:-109];
      const R=transform(xyz[0]-mx*(i+1)*13,xyz[1]-my*26,xyz[2],i===0?1:i===1?.79:.5,.4+.16*sin(.7*time+i),i===2?-.74:.55+.14*cos(time+i),.4*time*(i===0?1:-1)+i*2);
      mesh(renderer.soft?33:60,2,(u,v)=>R(sin(TAU*u)*123,cos(TAU*u)*123,(v-.5)*30),s.peel,.24);
      billboard(R,0,0,15,250,250,0,slice,.12,3);
    }
    drink(T,s,slice,.39*sin(time*.85)+mx*.39-.72*k);
  }
  function prepareRenderer(force2d) {
    renderer=null;
    if(!force2d) {
      try { renderer=hardware(stage) } catch { renderer=null }
    }
    if(!renderer) {
      const clean=stage.cloneNode(false);stage.replaceWith(clean);stage=clean;
      renderer=software(stage);
    } else {
      stage.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        prepareRenderer(true);resize();wake();
      },{once:true});
    }
    root.dataset.renderer=renderer.soft?'2d':'webgl2';
  }
  const scrub=$('progress'),seekButtons=[...document.querySelectorAll('[data-seek]')],flavors=[...document.querySelectorAll('[data-taste]')];
  const hot=document.querySelector('.warm'),words=$('action-label');
  const studioData=[['Кассета','Ферромагнитная лента'],['Спираль','Медь и графит'],['Колибри','Перо за пером']];
  let chapter=-1;
  function resize() {
    const hero=$('hero').getBoundingClientRect();
    const w=hero.width,h=hero.height,x=w*.5,limit=document.querySelector('.deck').getBoundingClientRect().top-hero.top;
    const head=document.querySelector('header').getBoundingClientRect().bottom-hero.top;
    const y=(head+limit)/2;
    const k=min(w/(mode==='pop'&&h>w?1060:1180),(limit-head)/(mode==='pop'?790:808));
    const dpr=min(window.devicePixelRatio||1,renderer.soft?1.5:2,sqrt((renderer.soft?2100000:3600000)/max(1,w*h)));
    size={w,h,x,y,k:max(k,.035),dpr};
    for(const c of [stage,backdrop]){
      const W=max(1,round(w*dpr)),H=max(1,round(h*dpr));
      if(c.width!==W)c.width=W;
      if(c.height!==H)c.height=H;
    }
  }
  function ui() {
    const n=current<.28?0:current<.685?1:2;
    if(mode==='studio') {
      const v=round(current*1000);
      if(scrub.value!==String(v))scrub.value=String(v);
      scrub.style.setProperty('--at',(v*.1)+'%');
      root.dataset.progress=current.toFixed(4);
      hot.style.opacity=String(smooth(.305,.4,current)*(1-smooth(.47,.59,current))*.67);
      if(n!==chapter) {
        $('label').textContent='0'+(n+1)+' / 03';
        $('chapter').textContent=studioData[n][0];
        $('detail').textContent=studioData[n][1];
        seekButtons.forEach((b,j)=>b.classList.toggle('current',j===n));
        scrub.setAttribute('aria-valuetext',studioData[n][0]);
        stage.setAttribute('aria-label',['Кассета с вращающимися катушками и медной лентой','Медная лента сворачивается в спираль','Металлическая колибри машет крыльями'][n]);
        chapter=n;
      }
    }
  }
  function actionText() {
    words.textContent=reverse?'Смотать ленту':'Превратить в птицу';
    $('motion-toggle').classList.toggle('reverse',reverse);
  }
  function display(next,taste=flavor) {
    mode=next;flavor=taste;chapter=-1;
    const isPop=next==='pop';
    const s=tastes[flavor];
    root.dataset.mode=mode;root.dataset.flavor=s.id;
    $('mode-studio').setAttribute('aria-pressed',String(!isPop));
    $('mode-pop').setAttribute('aria-pressed',String(isPop));
    $('scrub').hidden=$('motion-toggle').hidden=isPop;
    $('flavors').hidden=$('flavor-next').hidden=!isPop;
    flavors.forEach((b,j)=>b.setAttribute('aria-pressed',String(flavor===j)));
    if(isPop) {
      $('chapter').textContent=s.title;
      $('detail').textContent='ZING / 330 мл';
      $('label').textContent='0'+(flavor+1)+' / 03';
      stage.setAttribute('aria-label','Газировка ZING, '+s.title+'. Вращается на фоне цитрусовых долек.');
    }
    document.querySelector('meta[name="theme-color"]').content=isPop?s.dark:'#f5f0e2';
    if(!pause) enterTime=time;
    actionText();ui();resize();
    $('status').textContent=isPop?s.title:studioData[chapter][0];
  }
  function clearSwitch(finish) {
    if(finish&&switchAction)switchAction();
    switchAction=null;switchTime=-1;$('wipe').style.opacity='0';
  }
  function transition(next,taste=flavor) {
    clearSwitch(false);
    if(next===mode&&taste===flavor){wake();return}
    if(pause||motionOff.matches) {
      display(next,taste); wake(); return;
    }
    switchTime=time;
    switchAction=()=>display(next,taste);
    const f=tastes[taste];
    $('wipe').style.background='linear-gradient(112deg,'+f.peel+' 0% 26%,'+f.sun+' 26% 64%,#fff5dc 64% 69%,'+f.base+' 69% 100%)';
    wake();
  }
  function wipe() {
    if(switchTime<0)return;
    const t=clamp((time-switchTime)/.57),s=smooth(0,.5,t),q=smooth(.5,1,t);
    if(t>=.5&&switchAction){switchAction();switchAction=null}
    if(t>=1){clearSwitch(false);return}
    const edge=-45+145*s,left=-45+145*q;
    const w=$('wipe');
    w.style.opacity='1';
    w.style.clipPath='polygon('+left+'% 0,'+edge+'% 0,'+(edge+45)+'% 100%,'+(left+45)+'% 100%)';
  }
  function seek(t,immediate=false) {
    target=clamp(t);
    if(immediate||pause||motionOff.matches)current=target;
    reverse=target>.5;
    actionText();ui();wake();
  }
  function setPaused(p) {
    pause=p;root.dataset.paused=String(pause);
    $('pause').title=pause?'Продолжить':'Пауза';
    $('pause').setAttribute('aria-label',$('pause').title);
    if(pause)clearSwitch(true);
    lastTime=0; wake();
  }
  function wake() {
    if(!request&&!document.hidden)request=window.requestAnimationFrame(frame);
  }
  function frame(stamp) {
    request=0;
    if(document.hidden)return;
    const dt=pause||!lastTime?0:clamp((stamp-lastTime)/1000,0,.076);
    lastTime=stamp;
    time+=dt;
    mx=mix(mx,goalX,1-exp(-dt*5));my=mix(my,goalY,1-exp(-dt*5));
    wipe();
    if(mode==='studio'&&target!==current) {
      current+=clamp(target-current,-dt/4.7,dt/4.7);
      if(abs(target-current)<.00001)current=target;
      ui();
    }
    const {x,y,k,dpr}=size;
    paper.resetTransform();paper.clearRect(0,0,backdrop.width,backdrop.height);
    paper.setTransform(dpr*k,0,0,k*dpr,dpr*x,dpr*y);
    renderer.begin();
    if(mode==='pop')pop();else studio(current);
    renderer.end();
    if(!pause)wake();
  }
  root.dataset.embed=String(opts.get('embed')==='1');
  current=target=clamp(Number(opts.get('progress'))||0);
  reverse=target>.5;
  prepareRenderer(opts.get('renderer')==='2d');
  display(opts.get('mode')==='pop'?'pop':'studio',max(0,tastes.findIndex(s=>s.id===opts.get('flavor'))));
  setPaused(pause);
  $('mode-studio').addEventListener('click',()=>transition('studio'));
  $('mode-pop').addEventListener('click',()=>transition('pop'));
  $('motion-toggle').addEventListener('click',()=>seek(reverse?0:1));
  $('flavor-next').addEventListener('click',()=>transition('pop',(flavor+1)%3));
  $('pause').addEventListener('click',()=>setPaused(!pause));
  scrub.addEventListener('input',()=>seek(Number(scrub.value)/1000,true));
  seekButtons.forEach(b=>b.addEventListener('click',()=>seek(+b.dataset.seek)));
  flavors.forEach(b=>b.addEventListener('click',()=>transition('pop',+b.dataset.taste)));
  const hero=$('hero');
  hero.addEventListener('pointermove',e=>{
    if(pause||motionOff.matches||e.pointerType==='touch')return;
    const rect=hero.getBoundingClientRect();
    goalX=clamp((e.clientX-rect.left)/rect.width*2-1,-1,1);
    goalY=clamp((e.clientY-rect.top)/rect.height*2-1,-1,1);
  });
  hero.addEventListener('pointerleave',()=>{goalX=goalY=0});
  window.addEventListener('resize',()=>{resize();wake()});
  if(typeof ResizeObserver==='function') {
    const watcher=new ResizeObserver(()=>{resize();wake()});
    watcher.observe(hero);watcher.observe(document.querySelector('.deck'));
  }
  document.addEventListener('visibilitychange',()=>{
    lastTime=0;
    if(document.hidden){window.cancelAnimationFrame(request);request=0}else wake();
  });
  motionOff.addEventListener('change',()=>{if(motionOff.matches)setPaused(true)});
})();
