---
title: "Demo: Designing the content model"
description: "How a shared entry structure connects articles, videos and project logs."
draft: false
type: "article"
date: "2026-11-26"
projects: ["demo-personal-website"]
companies: ["demo-technology"]
tags: ["Architecture","Astro"]
---

Illustrative verification content, not a published project report.

## The problem
Content should be stored once and appear wherever it is relevant.

## A small example
An article can reference a project and a company. The relation selector combines direct and derived references without duplicate results.

```ts
const hubTypes = ["projects", "companies", "ip"];
```

## Trade-offs
A static model keeps publication simple, but reference validation and stable URLs are essential.
