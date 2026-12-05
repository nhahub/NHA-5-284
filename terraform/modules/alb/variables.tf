variable "name_prefix" {
  description = "Prefix used for ALB resource names"
  type        = string
}

variable "vpc_id" {
  description = "VPC ID where the ALB and target group live"
  type        = string
}

variable "public_subnet_ids" {
  description = "List of public subnet IDs (at least 2 in different AZs)"
  type        = list(string)
}

variable "security_group_ids" {
  description = "List of security group IDs attached to the ALB"
  type        = list(string)
}

variable "target_instance_ids" {
  description = "List of EC2 instance IDs to register as targets"
  type        = list(string)
}

variable "target_port" {
  description = "Port on the target instances receiving HTTP traffic"
  type        = number
  default     = 80
}

variable "health_check_path" {
  description = "HTTP path for target group health checks"
  type        = string
  default     = "/"
}

variable "health_check_matcher" {
  description = "HTTP status codes considered healthy"
  type        = string
  default     = "200-399"
}
