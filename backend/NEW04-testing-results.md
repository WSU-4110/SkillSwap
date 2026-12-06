# NEW-04: Review and Search Filters

## Objective

Implement backend filters that allow users to filter reviews by star rating, sort reviews by date, and search for users by teaching skill and academic major.

## Implementation

- Added review filtering by rating (1–5).
- Added newest and oldest review sorting.
- Preserved the overall average rating and total review count.
- Added an optional major filter to the existing skill search.
- Added input validation and error handling.
- Preserved existing API functionality.

## Automated Testing

1. Filter reviews by rating — PASS
2. Sort reviews by oldest — PASS
3. Sort reviews by newest — PASS
4. Reject invalid ratings — PASS
5. Reject invalid sorting options — PASS
6. Handle no matching reviews — PASS
7. Preserve overall average rating and review count — PASS
8. Search users by skill and major — PASS
9. Search users without a major filter — PASS
10. Reject invalid major filters — PASS
11. Handle no matching users — PASS

## Testing Results

- Total tests: 11
- Passed: 11
- Failed: 0
- Success rate: 100%

## Pending Integration

- Verify functionality with the live database.
- Verify frontend integration.
- Confirm the selected filters meet the team's requirements.
- Complete integration after FR-15 and its dependencies are merged.

## Conclusion

All 11 automated backend tests passed using a mocked database. The review and search filters are ready for code review, with live integration verification pending.