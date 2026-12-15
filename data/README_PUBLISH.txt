FIS CRG Snapshot
Generated: 2026-12-15T23:24:22.310Z

Replace these four files in pwa-crg/data/:
  heads.json
  club_specs.json
  head_reference.json
  data_version.json

Operational heads: 1114
Reference-only heads: 3080
Total HeadDB rows: 4194
ClubSpecs rows: 6528

Publishing rule: heads.json contains HeadDB records that have at least one ClubSpecsDB row.
head_reference.json contains every HeadDB record in compact reference form.
No CRG application code changes are required.