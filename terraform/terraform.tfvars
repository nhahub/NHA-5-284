aws_region           = "us-east-1"
project_name         = "Tamer"
vpc_cidr             = "10.0.0.0/16"
availability_zones   = ["us-east-1a", "us-east-1b"]
public_subnet_cidrs  = ["10.0.1.0/24", "10.0.2.0/24"]
private_subnet_cidrs = ["10.0.10.0/24", "10.0.11.0/24"]

bastion_instance_type        = "t3.micro"
k3s_controller_instance_type = "t3.medium"
k3s_worker_instance_type     = "t3.medium"


key_name = "vockey"
# key_name        = "your-key-pair-name"  # Optional: uncomment if you have a key pair
admin_cidr = "0.0.0.0/0" # Change to your IP for better security



