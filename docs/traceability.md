# Requirements traceability

The IDs come from the Task 1 baseline in the student report. Commands are
in the [README](../README.md). Local test IDs are printed by the test scripts.

| Criterion | Requirements | Evidence to check |
| --- | --- | --- |
| AC-01 | FR-01 | T01 verifies the name, KBTU and introduction. |
| AC-02 | FR-02, FR-03 | T01 verifies KBTU, Lyceum No. 39 and 11 subjects. T03 to T05 verify the subject summary. |
| AC-03 | FR-04, FR-06 | T02 verifies the Projects and Work destinations. T03 to T05 check descriptions. T10 to T12 test project links. |
| AC-04 | FR-07 | T03 to T05 verify metadata, labels and text. T16 verifies UTF-8 and language characters. |
| AC-05 | NFR-01 | T07 and T08 check common sizes and horizontal overflow. T09 checks the mobile menu. |
| AC-06 | FR-09, NFR-04 | T01 checks the HTTPS profile link and safe link attributes. T03 to T05 check its translated labels and the privacy statement. |
| AC-07 | FR-08, NFR-03 | T02, T09, T13, T14 and T18 check navigation, mobile tab order, visible focus, names and contrast. |
| AC-08 | FR-10 | T06 checks reload in all three languages. T15, T24 and T25 cover storage failure and invalid values. |

T17 covers Edge when available. T19 to T22 check graceful failure and
literal text rendering. T23 measures local loads. T27 checks source,
dependencies, history and common private-data patterns.
