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

# Bastion host: SSH entry point from admin IP
resource "aws_security_group" "bastion" {
  name   = "${var.project_name}-bastion-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description = "SSH from admin"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.admin_cidr]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-bastion-sg" }
}

# Controller only: SSH from Bastion
resource "aws_security_group" "controller_admin" {
  name   = "${var.project_name}-controller-admin-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description     = "SSH from Bastion"
    from_port       = 22
    to_port         = 22
    protocol        = "tcp"
    security_groups = [aws_security_group.bastion.id]
  }
  tags = { Name = "${var.project_name}-controller-admin-sg" }
}

# ALB: public HTTP ingress
resource "aws_security_group" "alb" {
  name   = "${var.project_name}-alb-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description = "HTTP from internet"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "${var.project_name}-alb-sg" }
}

# Workers: HTTP from ALB only (Traefik on port 80) + SSH from Bastion
resource "aws_security_group" "public_web" {
  name   = "${var.project_name}-public-web-sg"
  vpc_id = aws_vpc.main.id

  ingress {
    description     = "HTTP from ALB"
    from_port       = 80
    to_port         = 80
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]
  }
  ingress {
    description     = "SSH from Bastion"
    from_port       = 22
    to_port         = 22
    protocol        = "tcp"
    security_groups = [aws_security_group.bastion.id]
  }
  tags = { Name = "${var.project_name}-public-web-sg" }
}

# Bastion Instance (Public Subnet)
module "bastion" {
  source = "./modules/ec2"

  instance_name               = "${var.project_name}-bastion-instance"
  ami_id                      = data.aws_ami.amazon_linux.id
  instance_type               = var.bastion_instance_type
  subnet_id                   = aws_subnet.public[0].id
  associate_public_ip_address = true
  security_group_ids          = [aws_security_group.bastion.id]
  key_name                    = var.key_name

  tags = {
    Job = "Bastion"
  }
}

# K3s Controller Instance (Private Subnet)
module "controller" {
  source = "./modules/ec2"

  instance_name               = "${var.project_name}-controller-instance"
  ami_id                      = data.aws_ami.amazon_linux.id
  instance_type               = var.k3s_controller_instance_type
  subnet_id                   = aws_subnet.private[0].id
  associate_public_ip_address = false
  security_group_ids          = [aws_security_group.cluster.id, aws_security_group.controller_admin.id]
  key_name                    = var.key_name

  tags = {
    Job = "Controller"
  }
}

# K3s Worker Instances (Private Subnets across AZs)
module "worker" {
  count  = var.worker_count
  source = "./modules/ec2"

  instance_name               = "${var.project_name}-worker-instance-${count.index}"
  ami_id                      = data.aws_ami.amazon_linux.id
  instance_type               = var.k3s_worker_instance_type
  subnet_id                   = aws_subnet.private[count.index % length(aws_subnet.private)].id
  associate_public_ip_address = false
  security_group_ids          = [aws_security_group.cluster.id, aws_security_group.public_web.id]
  key_name                    = var.key_name

  depends_on = [module.controller]
  tags = {
    Job = "Worker"
  }
}

# Application Load Balancer (Public Subnets -> Workers)
module "alb" {
  source = "./modules/alb"

  name_prefix         = lower(var.project_name)
  vpc_id              = aws_vpc.main.id
  public_subnet_ids   = aws_subnet.public[*].id
  security_group_ids  = [aws_security_group.alb.id]
  target_instance_ids = module.worker[*].instance_id
}

resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content = templatefile("${path.module}/inventory.tpl", {
    bastion_public_ip     = module.bastion.public_ip
    controller_private_ip = module.controller.private_ip
    worker_private_ips    = module.worker[*].private_ip
    labsuser_pem_path     = abspath("${path.module}/labsuser.pem")
  })
}
