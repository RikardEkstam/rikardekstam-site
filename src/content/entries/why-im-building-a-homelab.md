---
title: "Why I'm Building a Homelab"
description: "Why I started with isolation and recovery instead of a list of services to install."
type: article
projects: [homelab]
date: 2026-12-04
draft: false
tags: [Infrastructure, Architecture, Self-hosting]
---

A home server is easy to justify when you list everything it could run. That list was exactly what I needed to put aside. I wanted somewhere to learn and run useful services, but I didn’t want an experiment on a Sunday afternoon to become the reason the rest of the house lost connectivity.

I started with a different question: **what should I be able to break without anyone else noticing?** If I can stop the lab, change a service or rebuild a host without taking the rest of the network with it, I have somewhere safe to experiment. If every experiment is on the critical path, I’ve just built another system I have to be on call for.

## Draw the boundaries before picking the stack

I’m keeping network access, compute and storage as distinct responsibilities. That doesn’t require buying a machine for every role. It means I can reason about what changes when I restart a workload, what data needs to survive, and what stays available while I work.

There was a quicker route: keep adding containers to the storage box I already had. For a single low-risk service, I’d still consider it. But using the same machine for storage and every new experiment ties together two things I want to change at different rates. A separate compute host gives me somewhere to try new workloads without making a storage migration part of the same job. Reusing an existing laptop makes that choice cheaper to test. It leaves questions about unattended restarts, storage health and thermals, which I’ll check rather than assume away.

## Sequence the work so faults stay legible

I split the work into the network baseline, host preparation, and the first workload. If I change access rules, install a hypervisor and move applications in the same window, a failed connection could be any of those things. A baseline gives me something to compare against and a smaller change to undo.

That’s why the first progress I can point to is not a new dashboard. I tested guest connectivity from a client and checked that it could not reach selected internal services. I also exported the network configuration. That export is a recovery input, not evidence that I can restore everything. The laptop and its first workloads are still a separate milestone.

## What counts as a useful first version

I’m holding the first version to three checks: I can reach the workload from where I intend to use it; I can show that a client outside that boundary cannot; and I can stop or rebuild it without guessing where its data lives. I’m not trying to prove the whole lab is resilient on day one. I want a first workload whose failure and recovery I can explain. Once I have that, the second workload has a pattern to follow rather than a pile of assumptions.
