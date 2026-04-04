export const TEST_PROMPT =
`
For RecruitPro, a Minimal Viable Product (MVP) would focus on the absolute core functionalities to demonstrate the platform's value and gather initial feedback. This MVP prioritizes the primary user flows for both Admins and Users.

RecruitPro MVP: Core Job Portal Functionality
This MVP focuses on establishing the fundamental interaction between job posters (Admins) and job seekers (Users), allowing for basic job posting, application, and tracking.

Objective
Enable Admins to post jobs with essential details.

Allow Users to browse jobs and submit applications with a resume.

Provide Admins with the ability to review and update application statuses.

Tech Stack (As per document, no changes for MVP)
Frontend: Next.js (App Router)

Backend: Any choice (e.g., Node.js with Express, Python with FastAPI)

Styling: Tailwind CSS

ORM: Prisma (Postgres)

Authentication: NextAuth.js

File Uploads: Cloudinary or Firebase Storage

MVP User Roles & Core Features
1. Admin (Publisher)
Core Features:

Job Posting (Simplified):

Create a new job post with essential fields: Title, Department, Location, Salary.

Option to mark if a resume upload is required for the job. (Custom questions are out of scope for MVP).

Applications Table:

View a basic list of applications for a specific job.

Ability to update the status of an application to "Accepted," "Rejected," or "On Hold." (Filtering, searching, pagination, timestamps are out of scope for MVP).

Application Detail Page (Simplified):

View the uploaded resume (if provided).

Display the basic contact information of the applicant (e.g., name, email). (Answers to custom questions are out of scope for MVP).

2. User (Applicant)
Core Features:

Job Listings Page:

Browse a simple list of active job listings. (Filtering/searching/grid view are out of scope for MVP).

Job Details + Application Form:

View job details (Title, Department, Location, Salary).

Submit a basic application form including name, email, and resume upload (if required by the job). (Dynamic fields and optional structured onsite resume are out of scope for MVP).

Profile Dashboard (Simplified):

View a list of their own applications and their current statuses. (Editing personal info, saved onsite resume, notifications are out of scope for MVP).

Important MVP Considerations
Authentication: Implement basic user login/registration for both Admins and Users via NextAuth.js.

Data Validation: Basic validation for critical fields (e.g., required fields, PDF file type for resume, max 5MB size) using Zod.

UI: Focus on a clean, functional UI using only custom components and Tailwind CSS. No external UI libraries.

Single Application per Job: Enforce that each user can apply only once to a particular job.

Application Flow:

Admin posts a job (specifies if resume is required).

User browses jobs and applies (fills basic form, uploads resume if required).

Admin reviews the application and updates its status.

User can see the updated status on their simplified profile dashboard.

What's NOT in the MVP (Future Enhancements)
Admin Dashboard with stats, job status toggling, or detailed action logs.

Customizable application questions/forms.

Advanced filtering, searching, or pagination on application tables/job listings.

Optional structured onsite resume for users.

Notifications (in-app, email, or WebSocket).

Any form of external UI libraries like shadcn/ui.

Comprehensive user profile management (beyond viewing application status).

By focusing on these core functionalities, the MVP can be delivered quickly within the proposed timeline, providing a tangible product that demonstrates the platform's core value proposition.

`