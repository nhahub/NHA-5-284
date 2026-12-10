[jump]
bastion ansible_host=${bastion_public_ip}

[k3s_controller]
controller ansible_host=${controller_private_ip} private_ip=${controller_private_ip}

[k3s_workers]
%{ for i, ip in worker_private_ips ~}
worker-${i} ansible_host=${ip}
%{ endfor ~}

[k3s_cluster:children]
k3s_controller
k3s_workers

[all:vars]
ansible_user=ec2-user
ansible_ssh_private_key_file=${labsuser_pem_path}

[k3s_cluster:vars]
ansible_ssh_common_args='-o StrictHostKeyChecking=no -o ProxyCommand="ssh -W %h:%p -i ${labsuser_pem_path} -o StrictHostKeyChecking=no ec2-user@${bastion_public_ip}"'