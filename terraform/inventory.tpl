[k3s_controller]
controller ansible_host=${controller_public_ip} private_ip=${controller_private_ip}

[k3s_workers]
%{ for i, ip in worker_private_ips ~}
worker-${i} ansible_host=${ip}
%{ endfor ~}
