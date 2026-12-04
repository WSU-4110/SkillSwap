
# FR-15: View Ratings and Reviews

## Objective
Allow users to view other users' ratings and reviews before sending a skill-swap request.

## Implementation
- Created the GET /api/reviews/:userId endpoint.
- Added user authentication and ID validation.
- Retrieved ratings and review comments.
- Calculated the average rating and total reviews.
- Added a message when no reviews are available.
- Implemented error handling.

## Testing Results
1. Rejects unauthenticated users - PASS
2. Rejects invalid user IDs - PASS
3. Rejects nonexistent users - PASS
4. Successfully retrieves user reviews - PASS
5. Calculates average rating correctly - PASS
6. Displays message when no reviews exist - PASS
7. Handles database errors - PASS

## Summary
- Total tests: 7
- Passed: 7
- Failed: 0
- Success rate: 100%

## Pending Integration
Verify live database integration after FR-14 is integrated.
Frontend display must also be verified.

## Conclusion
All seven automated backend tests passed successfully using a mocked database.
