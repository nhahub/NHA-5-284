# Outputs - Updated to handle multiple workers
output "vpc_id" {
  description = "ID of the VPC"
  value       = aws_vpc.main.id
}

output "subnet_id" {
  description = "ID of the subnet"
  value       = aws_subnet.main.id
}

output "cluster_security_group_id" {
  description = "ID of the cluster security group"
  value       = aws_security_group.cluster.id
}

output "controller_admin_security_group_id" {
  description = "ID of the controller admin security group"
  value       = aws_security_group.controller_admin.id
}

# Worker outputs (arrays since count = 2)
output "worker_instance_ids" {
  description = "IDs of the worker EC2 instances"
  value       = module.worker[*].instance_id
}

output "worker_public_ips" {
  description = "Public IPs of the worker EC2 instances"
  value       = module.worker[*].public_ip
}

output "worker_private_ips" {
  description = "Private IPs of the worker EC2 instances"
  value       = module.worker[*].private_ip
}

# Controller outputs
output "controller_instance_id" {
  description = "ID of the controller EC2 instance"
  value       = module.controller.instance_id
}

output "controller_public_ip" {
  description = "Public IP of the controller EC2 instance"
  value       = module.controller.public_ip
}

output "controller_private_ip" {
  description = "Private IP of the controller EC2 instance"
  value       = module.controller.private_ip
}