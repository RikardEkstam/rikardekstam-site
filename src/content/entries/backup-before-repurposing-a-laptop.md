---
title: "Before I Reuse the Laptop, I Need a Way Back"
description: "Separating rollback from backup, and deciding what must be verified before the first hypervisor install."
type: article
projects: [homelab]
date: 2026-12-04
draft: false
tags: [Recovery, Infrastructure, Virtualisation]
---

The irreversible part of turning a spare laptop into a server is not choosing a hypervisor. It’s wiping a disk before I know whether it contains the only copy of something I need. The install is repeatable. Recovering a file I didn’t know I had is not.

I’m treating this as a small migration. The old machine and the future host have separate jobs, and a successful installer boot says nothing about whether I can get back to the old state.

## Three different things to recover

The first is **personal data**: the files worth preserving even if I never boot the previous OS again. The second is **the previous machine state**: the operating system, settings and applications. A file-level copy may be all I need for the first job. It isn’t a full rollback for the second. I’d keep a disk image only if there’s a real reason to restore that setup rather than reinstall it. I’m not taking an image just to feel safer.

The third is **the surrounding infrastructure**. I exported the network configuration before moving on from the network work. That backup doesn’t contain the laptop files, and it doesn’t prove the network will recover correctly. It’s a separate artifact with a separate recovery procedure. I haven’t completed a full network restore test, so I’m not counting one as done.

## Verify the copy from the other side

For the laptop, my gate before a destructive install is straightforward: identify the files and settings that matter, keep the copy off the target disk, then read representative files back from the backup destination. In practice I want to open a restored sample in a separate location, not just see a successful copy dialog. A checksum can confirm that a chosen file survived the transfer; it can’t tell me I selected everything that mattered. If the backup is encrypted, independent access to the recovery key is part of the check.

A full network restore is a different exercise. Restoring onto the live gateway just to tick a box would turn the recovery test into a household outage risk. I want a controlled window or isolated target, a usable config export, and a short list of post-restore checks for connectivity, name resolution and isolation. Until there’s evidence for that exercise, the accurate status is **configuration exported, restore unverified**.

## What has to be true before I move a service

Getting the laptop ready is not the same as promoting it to an always-on server. Before moving a workload, I want to establish what happens after an unattended reboot, whether sleep interferes with availability, and whether the disk and cooling are suitable under a representative load. None of those checks requires moving anything important first.

The first useful test is a disposable workload: bring it up, restart the host, then recover the workload from documented inputs. That lets me separate two questions that sound similar but aren’t: “Can I install this?” and “Can I run it without relying on what I happen to remember today?”
