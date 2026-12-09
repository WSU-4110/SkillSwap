# SkillSwap
SkillSwap is a website where students can connect to teach and learn skills from each other.

## Features

Our Sprint 1 work focuses on:

- Creating an account and logging in
- Creating and editing a profile
- Adding skills to teach
- Adding skills to learn
- Viewing other users’ profiles
- Matching users based on their skills

## Technologies

- Frontend: HTML, CSS, and JavaScript
- Backend: Node.js and Express
- Database: MySQL
- Version control: Git and GitHub

## Project Structure

- `frontend/` — Website pages, styles, and frontend JavaScript
- `backend/` — Server, API routes, and database connection
- `database/` — Database schema and setup scripts

## Running the Project

See the README files in the backend and database folders for setup instructions.

## Team

- Fatima Khiari
- Jamil Chahine
- Arpita Sunnha
- Lana Nassar
- Alaa Fadel

## Contribution Workflow

1. Create a new task branch from the latest main branch.
2. Implement and test the changes.
3. Push the branch and open a pull request.
4. Have a teammate review the pull request before merging.
5. Record the contribution in the team’s tracking spreadsheet.
6. Keep the merged branch for contribution tracking.
## Meeting and Review Migration Order

Run the database migrations in this order:

1. database/add-meetings.sql
2. database/add-reviews.sql

The meetings table must exist before creating the
reviews table because meeting_id is a foreign key.

## Third-Party Dependencies and Licenses

SkillSwap uses the following third-party open-source libraries:

| Library | License |
|---|---|
| [bcryptjs](https://www.npmjs.com/package/bcryptjs) | BSD-3-Clause |
| [cors](https://www.npmjs.com/package/cors) | MIT |
| [dotenv](https://www.npmjs.com/package/dotenv) | BSD-2-Clause |
| [Express](https://www.npmjs.com/package/express) | MIT |
| [express-session](https://www.npmjs.com/package/express-session) | MIT |
| [multer](https://www.npmjs.com/package/multer) | MIT |
| [mysql2](https://www.npmjs.com/package/mysql2) | MIT |
| [sharp](https://www.npmjs.com/package/sharp) | Apache-2.0 |
| [Jest](https://www.npmjs.com/package/jest) | MIT |
| [jest-environment-jsdom](https://www.npmjs.com/package/jest-environment-jsdom) | MIT |

## AI Acknowledgement

AI tools assisted with software development, debugging, unit testing, and CI configuration. Team members remain responsible for reviewing, testing, and maintaining their contributions.

## Testing and Continuous Integration

SkillSwap uses Jest for frontend and backend unit testing. GitHub Actions automatically executes the test suites to verify code changes.

[View GitHub Actions results](https://github.com/WSU-4110/SkillSwap/actions).
