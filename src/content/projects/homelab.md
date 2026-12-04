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
  - title: "Prepare the laptop and verify the recovery path"
    status: current
  - title: "Bring up the first isolated workload"
    status: next
outcomes:
  - "Guest connectivity and isolation were checked from a real client."
  - "A network configuration backup exists; a full restore is still unverified."
lessons:
  - "Test what should fail as deliberately as what should work."
  - "A backup file and a proven restore are two different milestones."
---

The interesting part of this build is not how many services I can run. It is whether I can change one of them without creating a maintenance problem elsewhere. I’m designing the network boundaries, choosing what belongs on the first server, and working out how I would undo each meaningful change.

I started with the network because adding workloads would make an unclear baseline harder to diagnose. The next step is to repurpose a laptop as a small virtualisation host. I’m documenting the build in the Journal, one decision and its evidence at a time.
