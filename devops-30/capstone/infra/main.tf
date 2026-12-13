terraform {
  required_version = ">= 1.5.0, < 2.0.0"
}

variable "release" {
  default = "report-v1"
}

resource "terraform_data" "release" {
  input = var.release
}

output "planned_release" {
  value = terraform_data.release.output
}
