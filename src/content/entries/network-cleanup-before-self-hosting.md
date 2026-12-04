---
title: "I Tested the Network Boundaries Before Adding More Services"
description: "What guest-network testing taught me about DNS, isolation and removing rules that no longer serve a purpose."
type: article
projects: [homelab]
date: 2026-12-04
draft: false
tags: [Networking, DNS, Verification]
---

I could add a new service to the network in an evening. The harder question was whether I could confidently say who would be able to reach it. Before adding another server, I needed a baseline I understood well enough to test.

I separated devices by the access they need, not by whether they happen to be wired or wireless. A VLAN helps distinguish traffic, but it is not the whole access policy. I had to think about traffic between segments, traffic between clients on the same segment, and shared services such as DNS. Those are different things to test. A routed block, for example, is not a substitute for guest client isolation.

## The feature I chose to remove

I wanted a guest network that could get people online without giving their devices the same access as mine. I also tested a captive portal, the sign-in page some guest networks display. It worked with one DNS path but not with the resolver setup I wanted to keep. I checked the portal’s redirect and exception settings; that didn’t resolve the interaction.

I removed the portal rather than change how the network resolves names to accommodate it. A password-protected guest network with client isolation met the actual requirement. For my use case, keeping the portal would have meant maintaining an additional dependency for a screen nobody needed.

## Test the failure cases from an actual client

I ran checks from a guest device, rather than treating the policy screen as proof. These are representative outcomes, not a diagram of the network:

| Check | Expected behaviour | Observed outcome |
| --- | --- | --- |
| Open an ordinary public site | Internet access works | Passed |
| Look up a public name | The intended resolver handles the request | Passed; the request appeared in the resolver log |
| Try a selected alternate DNS path | The tested path is denied | Denied |
| Open selected internal storage and admin interfaces | A guest cannot use either interface | Denied |
| Connect as a guest | No captive-portal screen appears | Passed |

The positive and negative checks matter together. If a browser can open a public page, that says little about what else it can open. If nothing works, a denied request may just be a side effect of broken connectivity. I wanted both outcomes in the same test session.

## Scope the claim to the evidence

I verified specific flows from a real client. I didn’t audit every protocol, device or resolver, and those tests don’t prove that encrypted DNS is impossible to use. I also don’t need to portray the network as finished forever. What I have now is a documented baseline: the access I meant to allow works, the boundaries I tested held, and the guest setup no longer depends on a portal that complicated the design. That’s a better starting point for the first host than a longer rule list I can’t explain.
