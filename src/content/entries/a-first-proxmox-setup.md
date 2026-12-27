---
title: "A First Proxmox Setup: What Goes in a Virtual Machine?"
description: "How I built and tested reusable Debian, Docker and LXC templates before deciding where to run the services in my homelab."
type: article
projects: [homelab]
date: 2026-12-27
draft: false
tags: [Infrastructure, Architecture, Virtualisation]
---

The laptop that I prepared earlier is now running Proxmox. Installing the hypervisor was only the first step. Before moving applications onto it, I wanted to establish how I could make new machines repeatable, resource-efficient and easy to recover when something goes wrong.

A homelab on reused hardware is a useful constraint. The host cannot run every application in its own general-purpose virtual machine indefinitely. Equally, I do not want to put everything inside one operating system just to save memory. The decisions about isolation, lifecycle and resource allocation matter more than the number of machines in the management interface.

## Three reusable templates

I prepared three reusable starting points:

- **Debian VM:** A general Linux environment with a separate guest kernel and a repeatable first boot.
- **Docker VM:** A host for application stacks with Docker Engine and Compose already available, but no application containers or data baked in.
- **Debian LXC:** An unprivileged Linux container for suitable services that do not need an independent kernel.

A virtual machine gives a workload its own operating system kernel. That is useful when the guest needs different kernel-level behaviour, its own update lifecycle, or a more distinct isolation boundary. LXC containers share the host kernel. They are useful for small Linux services but the shared kernel is a relevant part of their trust model, even when the containers are unprivileged.

Docker solves another problem: packaging an application together with its dependencies. Running Docker inside a VM still leaves the VM as the outer workload boundary. I can replace an application container without rebuilding the Docker host. I can also update or replace the host without treating the whole homelab as one application.

I deliberately kept the template set small. I do not need a different base image for each future service if the differences can be expressed in its own deployment configuration. Templates should contain repeatable machine setup; application deployment should contain application-specific configuration and data.

## A clone must be a new machine

An operating system image can look perfectly healthy and still make a bad template. If its machine identity is copied unchanged, services that rely on that identity may see multiple instances as the same system. Copying an SSH host key is another example of a machine-specific detail that does not belong in every clone.

For the VMs, I used Cloud-Init as the first-boot configuration mechanism and checked its completion together with the guest agent. I created disposable instances from the templates rather than relying on the builder itself. Two clones from the Docker template completed Cloud-Init with different machine identities. The plain Debian validation instance booted, reported a working guest agent, obtained network configuration and synchronised its clock.

I used the same principle for the LXC template. Its final disposable clone had its own machine identity and SSH host key, an active SSH service, working DHCP and DNS, and no failed units reported by the service manager. I compared the host key fingerprint to those from other test containers. The comparison establishes uniqueness without exposing those identifiers.

These are deliberately narrow checks. They say that a new instance starts with the expected baseline; they do not prove that every future application, firewall rule or recovery procedure will work.

## Measure before placement

I also measured the guest environments before adding any real workload. The unprivileged container used roughly 20 MiB of memory in the host's reading after startup. The plain Debian and Docker VMs reported hundreds of MiB of used memory inside their respective guest operating systems.

Those numbers are not an apples-to-apples benchmark. A container memory reading on the hypervisor is not the same metric as memory used inside a VM, and a quiet guest says little about how a production service behaves during peak load. What matters here is that lightweight services deserve a different placement decision from an entire VM running several application stacks.

For subsequent workloads, I will compare actual host-side resource usage under representative activity, including startup and restart. I also intend to distinguish allocated memory from observed use. A VM can be configured with a resource ceiling significantly higher than what it consumes at idle; that does not make the unused allocation a reliable reserve for other guests.

## Network and time are part of the baseline

A repeatable environment needs more than a successful boot. Each guest should obtain expected network settings in its assigned environment, resolve names through the intended resolver and maintain consistent time. I tested these behaviours in disposable guests. In the network-boundary tests, I also checked expected failures as well as successful access.

Time synchronisation is particularly important once several services produce logs, scheduled jobs or events. Even a useful individual log becomes harder to correlate if the clocks disagree. The test VMs showed a synchronised clock, but that is evidence for the tested environments rather than a claim about every possible guest or network path.

## What is ready and what is not

The three templates have been created and verified through disposable instances. The host can run virtual machines and lightweight containers, and I now have a consistent starting point for the next services.

I have not yet moved the permanent application stack onto it. An original template backup was successfully created, but the ability to restore a workload from an independent backup remains a separate milestone. Before relying on the host for important services, I want to test that recovery path as well.

The next decision will be which workloads must remain available, which can run on demand and which can wait for more capacity. That is the part of the infrastructure I want to get right before I start filling the system with applications.
