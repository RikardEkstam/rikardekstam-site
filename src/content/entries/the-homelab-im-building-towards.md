---
title: "The Homelab I’m Building Towards"
description: "The target architecture for my homelab: separate network roles, two DNS resolvers, a small virtualisation host, and monitoring that can tell me when the host is down."
type: article
projects: [homelab]
date: 2026-12-04
draft: false
tags: [Infrastructure, Architecture, Networking]
---

I want to open an internal service by name without having to know which machine it’s running on. I also want to be able to take that machine down without taking the rest of the house with it. Those two goals explain more about this homelab than a list of the services I might install.

This is the setup I’m building towards, not a diagram of the live network. The UniFi network is in use, the first local resolver is working, and I’ve tested selected network boundaries from a real guest client. I’ve also used Teleport for remote access. The second resolver, virtualisation host, internal proxy and separate monitoring node are part of the target design; I’m not claiming they’re in service yet.

## UniFi: give each network a job

The UniFi gateway handles DHCP, routing and firewall policy; the switches and access points carry the network segments. I use VLANs to group devices by what access they need. Each segment has its own subnet, and DHCP reservations give infrastructure with dependants a predictable address. That helps with operations, but the addressing scheme isn’t what enforces access.

The [UniFi zone firewall](https://help.ui.com/hc/en-us/articles/115003173168-Zone-Based-Firewalls-in-UniFi) is where I decide which kinds of traffic may cross between zones. Being on the same physical switch doesn’t make a guest device, a smart appliance and a server equally trusted. I add exceptions for a specific need instead of treating access to one service as permission to reach its neighbours. I also test from the client side; an orderly-looking rules page doesn’t tell me whether the rule does what I meant.

## Technitium and Traefik solve different parts of the same request

I want two [Technitium DNS](https://technitium.com/dns/help.html) instances on separate hosts. Both should answer for the internal names and apply the same DNS-level filtering for ads and trackers, so the second is useful without turning into an unfiltered fallback. I don’t want DNS to disappear because the compute host is rebooting. Nor do I want to assume every client will prefer the first resolver and only try the other when it fails. I’ll test with each instance offline in turn, checking both a normal lookup and a name that should be filtered.

Technitium answers **“where is this name?”** Traefik answers **“which web service gets this request?”** For an internal web service, DNS gives the browser the proxy’s address. The browser still requests the service by name, and [Traefik matches the requested host name](https://doc.traefik.io/traefik/reference/routing-configuration/other-providers/docker/) and forwards the request to the selected backend. If I move the backend, I can change where Traefik sends the request without making everyone learn a new URL.

That keeps two failure cases easy to tell apart. If the proxy is down, internal names should still resolve even though proxied web apps won’t open. And a name resolving doesn’t make a service reachable or authenticated. Firewall and application access controls still have their own jobs.

## Proxmox for workload boundaries, Docker for application boundaries

The plan is to run Proxmox on a repurposed laptop. I want a dedicated Home Assistant VM and a separate Debian VM for Docker. They’ll share physical hardware but have different maintenance cycles. Rebuilding the Docker host should not include reinstalling Home Assistant. Losing the physical laptop would still affect both, so two VMs on one host do not count as high availability.

Inside the Docker VM, I’ll use [user-defined Docker networks](https://docs.docker.com/engine/network/drivers/bridge/) so containers that belong together can talk by service name. The point isn’t to put every container on one shared network. An app and its database can share a network without the database needing to be reachable from the rest of the LAN. Traefik should reach the web backends it serves, not every dependency those backends use. I want to be able to look at a deployment and tell which connections are deliberate.

## Remote access and outbound tunnels are separate choices

[Teleport](https://help.ui.com/hc/en-us/articles/5246403561495-UniFi-Gateway-Teleport-VPN) gives me a way into selected parts of the network when I’m away. An [outbound VPN](https://help.ui.com/hc/en-us/articles/7951513517079-UniFi-Gateway-Introduction-to-VPNs) is a different decision: whether particular traffic should leave through a tunnel, and what should happen to that traffic if the tunnel drops. Using one doesn’t imply that the other is configured.

I want to decide this per use case rather than send everything through a tunnel by default. Where a workload really does require VPN egress, I’ll check the normal path and the failure case. I don’t want a status icon that says “connected” to be the only evidence of how traffic is routed.

## Let a separate machine notice when the lab is down

I’m reserving a separate Raspberry Pi for basic monitoring. If the only monitor runs inside the same host as the workloads it checks, a host failure can take out the witness as well. A small independent node can tell me whether the host is reachable, whether DNS still answers, and whether a real HTTP request reaches a service. Those checks answer different questions. A responding machine is not the same thing as a working application.

The Pi still shares parts of the environment, such as power and networking. It won’t make the lab highly available. Its job is to help me distinguish a dead host from a DNS problem or a failed application without having to start by guessing.

## How I’ll know the design holds

I’ll bring up one disposable web service before moving anything I depend on. Then I’ll take down one resolver, restart the compute host, and stop the backend in separate tests. I expect the results to be different and explainable: name resolution survives a resolver outage, the household network survives a host restart, and a backend failure doesn’t look like a network-wide outage. I’ll repeat the access checks from an authorised client and a guest.

That’s the milestone I care about. Not that the diagram says the system has layers, but that when one layer fails, I can tell which one it was and what is meant to keep working.
