
# Shared by all nodes: free traffic between cluster members, all egress
resource "aws_security_group" "cluster" {
  name   = "${var.project_name}-cluster-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description = "All traffic between cluster nodes"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    self        = true
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-cluster-sg" }
}

# Controller only: admin access from the user's IP
resource "aws_security_group" "controller_admin" {
  name   = "${var.project_name}-controller-admin-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }
  ingress {
    description = "Kubernetes NodePort services"
    from_port   = 30000
    to_port     = 32767
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }
  tags = { Name = "${var.project_name}-controller-admin-sg" }
}



# Public web traffic (Ingress / Traefik on port 80 & 443)
resource "aws_security_group" "public_web" {
  name   = "${var.project_name}-public-web-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description = "HTTP from internet"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-public-web-sg" }
}

# EC2 Instance Module
module "controller" {
  source = "./modules/ec2"

  instance_name      = "${var.project_name}-controller-instance"
  ami_id             = data.aws_ami.amazon_linux.id
  instance_type      = var.k3s_controller_instance_type
  subnet_id          = aws_subnet.main.id
  security_group_ids = [aws_security_group.cluster.id, aws_security_group.controller_admin.id]
  key_name           = var.key_name

  tags = {
    Job = "Controller"
  }
}



module "worker" {
  count  = var.worker_count
  source = "./modules/ec2"

  instance_name      = "${var.project_name}-worker-instance-${count.index}"
  ami_id             = data.aws_ami.amazon_linux.id
  instance_type      = var.k3s_worker_instance_type
  subnet_id          = aws_subnet.main.id
  security_group_ids = [aws_security_group.cluster.id, aws_security_group.public_web.id,aws_security_group.controller_admin.id]
  key_name           = var.key_name

  depends_on = [module.controller]
  tags = {
    Job = "Worker"

  }
}

resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content = templatefile("${path.module}/inventory.tpl", {
    controller_public_ip  = module.controller.public_ip
    controller_private_ip = module.controller.private_ip
    worker_private_ips    = module.worker[*].private_ip
  })
}
