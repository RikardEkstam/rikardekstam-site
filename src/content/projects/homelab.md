---
title: "Homelab"
description: "Building a home lab I can change, test and recover without making the rest of the house depend on it."
draft: false
status: building
featured: false
tags: [Infrastructure, Networking, Recovery]
goal: "Build a small, maintainable platform for self-hosting and technical experiments, using hardware I already have where it makes sense."
progress:
  - title: "Test the network boundaries and record the baseline"
    status: done
  - title: "Export a copy of the network configuration"
    status: done
  - title: "Install the virtualisation host and verify reusable guest templates"
    status: done
  - title: "Verify independent backups and restore"
    status: current
  - title: "Bring up the first permanent workload"
    status: next
outcomes:
  - "Guest connectivity and isolation were checked from a real client."
  - "A network configuration backup exists; a full restore is still unverified."
  - "Three reusable Debian, Docker and unprivileged LXC templates were verified in disposable guests."
lessons:
  - "Test what should fail as deliberately as what should work."
  - "A backup file and a proven restore are two different milestones."
---

The interesting part of this build is not how many services I can run. It is whether I can change one of them without creating a maintenance problem elsewhere. I’m designing the network boundaries, choosing what belongs on the first server, and working out how I would undo each meaningful change.

I started with the network because adding workloads would make an unclear baseline harder to diagnose. The laptop now runs Proxmox, and reusable guest templates have passed first-boot checks. Independent backup and restore remain the next milestone before moving permanent services. I’m documenting the build in the Journal, one decision and its evidence at a time.
