# ADR-0002: Full rewrite, ported one conversion at a time

## Status and date

Accepted, 2026-12-29, David Hoyt.

## Context

The previous version did not meet the standards, had failing tests and no CI.

## Decision

Rebuild on the current standards. Establish the structure and the checks first, then
port conversions as docs/PORTING.md describes.

## Alternatives rejected and why

- Refactor in place: every file would change, with failing tests as the safety net.

## Consequences

The rewrite lacks most conversions until porting ends. The previous version remains
in the history as a record of its features, not of correct results.
