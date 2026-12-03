---
title: "Building In Progress"
description: "From a Vite landing page to an Astro site that documents my work. See how one Markdown article can appear in the Journal and a project hub without duplication."
draft: false
status: building
featured: true
tags: [Astro, TypeScript, Frontend architecture]
image: /images/journal/content-model.svg
imageAlt: "Content model: one Markdown file and one article address, linked from the Journal and optionally a project or company hub."
goal: "Give people a place to see what I build, how I make decisions, and what is still in progress."
progress:
  - title: "Build the homepage and visual system"
    status: done
  - title: "Ship the Journal and the company pages"
    status: done
  - title: "Turn the site itself into the first project case"
    status: current
  - title: "Document another build end to end"
    status: next
outcomes:
  - "The live Journal gives the first build log its own address. The company pages are already live."
  - "The site builds to static pages without a content API or a database."
lessons:
  - "A standalone note should work before it has a project to live under."
  - "A content model is useful when it reflects how people find the work, not just how files are organised."
---

My role spans the visual direction, frontend implementation and the way content is organised. The first version was a single TypeScript and Vite page. It introduced the work, but it gave me nowhere to put the decisions and lessons that came out of each build.

I kept TypeScript and moved the content to Astro. Projects, Journal entries and company pages each have a clear job. An article lives in one Markdown file and has one address. When it belongs to a project, that project can link to it without a copy. Astro generates the pages at build time, and the build checks references before they reach the site.
