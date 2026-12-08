output "vpc_id" {
  description = "ID of the VPC"
  value       = aws_vpc.main.id
}

output "public_subnet_ids" {
  description = "IDs of the public subnets"
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "IDs of the private subnets"
  value       = aws_subnet.private[*].id
}

output "cluster_security_group_id" {
  description = "ID of the cluster security group"
  value       = aws_security_group.cluster.id
}

output "controller_admin_security_group_id" {
  description = "ID of the controller admin security group"
  value       = aws_security_group.controller_admin.id
}

# Bastion outputs
output "bastion_instance_id" {
  description = "ID of the bastion EC2 instance"
  value       = module.bastion.instance_id
}

output "bastion_public_ip" {
  description = "Public IP of the bastion EC2 instance"
  value       = module.bastion.public_ip
}

# ALB outputs
output "alb_dns_name" {
  description = "DNS name of the Application Load Balancer"
  value       = module.alb.alb_dns_name
}

# Worker outputs
output "worker_instance_ids" {
  description = "IDs of the worker EC2 instances"
  value       = module.worker[*].instance_id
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

output "controller_private_ip" {
  description = "Private IP of the controller EC2 instance"
  value       = module.controller.private_ip
}
