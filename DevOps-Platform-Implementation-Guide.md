# Complete Step-by-Step Implementation Guide

## Complete DevOps Platform for Multi-Team Software Development

We will treat this as a complete software engineering project, from an empty folder to a fully operational, cloud-deployed DevOps platform.

I will cover all 25 tasks, including the actual commands, folder structures, source code, configuration files, integrations, testing procedures and final demonstration.

The important thing is that **every stage must produce a working result before we move to the next stage.**

I recommend developing the platform in two environments:

1. **Local development:** Build and test everything on your Windows computer using Docker Desktop and a local Kubernetes cluster.
2. **Cloud deployment:** Deploy the completed platform on AWS using Terraform and Kubernetes.

This approach reduces cloud expenses and makes troubleshooting much easier.

---

# Part A — Final system architecture

## 1. What exactly are we building?

We are building an Internal Developer Platform (IDP).

Imagine an organization with two development teams:

- Team A: Develops a Customer Management System.
- Team B: Develops an Inventory Management System.

Instead of configuring Docker, GitHub Actions, Kubernetes and deployments independently, both teams use our platform.

The platform will provide a central dashboard.

A developer will:

1. Log in.
2. Select their team.
3. Create a project.
4. Select a project template.
5. Enter the project name.
6. Click Create Project.
7. The platform creates a GitHub repository.
8. The platform generates the application files.
9. GitHub Actions builds and tests the application.
10. Docker builds the container image.
11. Trivy scans the image.
12. The image is uploaded to GitHub Container Registry.
13. Argo CD deploys the application to Kubernetes.
14. Prometheus and Grafana monitor the application.
15. Loki collects application logs.

This is the principal workflow that we will implement.

## 2. Technology architecture

**Developer Portal**

React.js + TypeScript

Login · Dashboard · Teams · Projects · Deployments

**Platform Backend**

Node.js + Express + PostgreSQL

Authentication · RBAC · Project Generator · GitHub Integration

**CI/CD and Container Pipeline**

GitHub Actions + Docker + Trivy + GHCR

**GitOps and Deployment**

Argo CD + Helm + Kubernetes

**Cloud Infrastructure**

AWS + Terraform

**Observability and Security**

Prometheus + Grafana + Loki + Trivy

## 3. Final folder structure

Our final project will use the following structure.

```
E:\DevOpsPlatform
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── context/
│   │   └── layouts/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── database/
│   └── schema.sql
│
├── templates/
│   ├── node-template/
│   └── python-template/
│
├── docker/
│   ├── Dockerfile.node
│   └── Dockerfile.python
│
├── github-actions/
│   ├── node-ci.yml
│   └── python-ci.yml
│
├── terraform/
│   ├── modules/
│   └── environments/
│
├── kubernetes/
│   ├── namespaces/
│   ├── deployments/
│   └── services/
│
├── helm/
│   └── application/
│
├── argocd/
│   └── applications/
│
├── monitoring/
│   ├── prometheus/
│   ├── grafana/
│   └── loki/
│
├── security/
│   └── trivy/
│
├── docs/
│
├── docker-compose.yml
├── .env.example
└── README.md
```

We will create the directories as we need them rather than creating empty files for everything.

---

# Part B — Complete implementation roadmap

The 25 original tasks are retained below, with their implementation stages.

| Stage | Implementation | Original tasks |
| --- | --- | --- |
| 1 | Requirements and problem analysis | 1 |
| 2 | Architecture and system design | 2 |
| 3 | Developer portal | 3 |
| 4 | Project templates | 4 |
| 5 | Docker templates | 5 |
| 6 | CI templates | 6 |
| 7 | CD templates | 7 |
| 8 | Terraform modules | 8 |
| 9 | Kubernetes and Helm | 9 |
| 10 | AWS infrastructure | 10 |
| 11 | Kubernetes deployment | 11 |
| 12 | Argo CD installation | 12 |
| 13 | GitHub integration | 13 |
| 14 | Automated project creation | 14 |
| 15 | Automated container builds | 15 |
| 16 | Security scanning | 16 |
| 17 | Automated Kubernetes deployment | 17 |
| 18 | Monitoring | 18 |
| 19 | Centralized logging | 19 |
| 20 | Role-based access | 20 |
| 21 | Staging and production | 21 |
| 22 | Two independent teams | 22 |
| 23 | Failure testing | 23 |
| 24 | Documentation | 24 |
| 25 | Developer onboarding | 25 |

Now we will go through each stage in implementation order.

---

# Phase 1 — Requirements and system analysis

## Stage 1: Identify problems faced by development teams

**Objective:** Understand why organizations need a centralized DevOps platform.

### Step 1.1 — Identify the problems

We will use these problems as the basis of our project.

| No. | Existing problem | Our solution |
| --- | --- | --- |
| 1 | Manual project creation | Automated project generator |
| 2 | Different project structures | Standardized templates |
| 3 | Manual Docker configuration | Docker templates |
| 4 | Inconsistent testing | Standard CI pipelines |
| 5 | Manual deployment | Automated CD |
| 6 | Manual infrastructure setup | Terraform |
| 7 | Complex Kubernetes configuration | Kubernetes and Helm templates |
| 8 | No centralized monitoring | Grafana |
| 9 | Scattered application logs | Loki |
| 10 | No standard security checks | Trivy |
| 11 | No team-level permissions | RBAC |
| 12 | Difficult developer onboarding | Documentation portal |

### Step 1.2 — Define system users

We will create three user roles.

| Role | Permissions |
| --- | --- |
| Administrator | Manage users, teams, projects and platform settings |
| Team Lead | Manage projects and members belonging to their team |
| Developer | Create projects and manage permitted projects |

### Step 1.3 — Define two demonstration teams

Team A:

- Name: Alpha Development Team
- Project: Customer Management System
- Application: Node.js REST API

Team B:

- Name: Beta Development Team
- Project: Inventory Management System
- Application: Python REST API

### Step 1.4 — Write functional requirements

Our platform must support:

- User login and logout.
- Team creation.
- Project creation.
- Template selection.
- GitHub repository creation.
- Docker image creation.
- Automated testing.
- Security scanning.
- Kubernetes deployment.
- Deployment status.
- Monitoring.
- Logging.
- User permissions.

**Deliverable:** Requirements Specification Document.

---

# Phase 2 — System design

## Stage 2: Design the platform architecture

### Step 2.1 — Design the application flow

The application creation workflow will be:

```
Developer Login
      |
      v
Select Team
      |
      v
Create Project
      |
      v
Select Template
      |
      v
Backend Generates Project
      |
      v
Create GitHub Repository
      |
      v
Push Project Files
      |
      v
GitHub Actions
      |
      v
Run Tests
      |
      v
Build Docker Image
      |
      v
Trivy Security Scan
      |
      v
Push Image to GHCR
      |
      v
Update Deployment Configuration
      |
      v
Argo CD
      |
      v
Kubernetes Deployment
      |
      v
Monitoring and Logging
```

### Step 2.2 — Design the database

We will use PostgreSQL.

Create the following database tables:

| Table | Purpose |
| --- | --- |
| users | User accounts |
| teams | Development teams |
| team_members | Team membership |
| projects | Registered projects |
| templates | Project templates |
| repositories | GitHub repositories |
| deployments | Deployment history |
| environments | Staging and production |
| audit_logs | User activities |

### Step 2.3 — Design security

We will implement:

- Password hashing using bcrypt.
- JWT authentication.
- Role-based access control.
- Environment variables for secrets.
- GitHub tokens stored securely.
- API validation.
- Audit logging.

**Deliverable:** System architecture diagram, database ER diagram, use-case diagram and sequence diagrams.

---

# Phase 3 — Developer portal

## Stage 3: Build the React developer portal

### Step 3.1 — Create the React project

Open PowerShell in VS Code.

Execute:

```
cd E:\DevOpsPlatform

npm create vite@latest frontend -- --template react-ts
```

Enter:

```
cd frontend
npm install
```

Install supporting libraries:

```
npm install axios react-router-dom lucide-react
```

We will use:

- React for interface development.
- TypeScript for safer code.
- React Router for navigation.
- Axios for API communication.
- Lucide for icons.

### Step 3.2 — Create frontend folders

Inside `frontend/src`, create:

```
components/
pages/
layouts/
services/
context/
```

### Step 3.3 — Create portal pages

Create these pages:

| File | Purpose |
| --- | --- |
| Login.tsx | Login screen |
| Dashboard.tsx | Main dashboard |
| Teams.tsx | Team management |
| Projects.tsx | Project listing |
| CreateProject.tsx | New project creation |
| Deployments.tsx | Deployment status |
| Monitoring.tsx | Monitoring information |
| Users.tsx | User administration |
| Documentation.tsx | Documentation |

### Step 3.4 — Design the dashboard

Dashboard should show:

- Total projects.
- Total teams.
- Active deployments.
- Failed deployments.
- Recent project activities.
- Deployment status.

### Step 3.5 — Add navigation

Sidebar:

```
DevOps Platform
│
├── Dashboard
├── Teams
├── Projects
│   ├── All Projects
│   └── Create Project
├── Deployments
├── Monitoring
├── Documentation
└── Administration
    └── Users
```

### Step 3.6 — Connect frontend to backend

We will create an Axios service.

Example file:

`frontend/src/services/api.ts`

```
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
});

export default api;
```

**Testing:** Open the portal in a browser and verify that navigation works.

**Deliverable:** Functional React developer portal.

---

# Phase 4 — Backend development

The backend will control all platform operations.

We will use Node.js, Express and PostgreSQL.

### Step 4.1 — Initialize backend

Open another VS Code terminal:

```
cd E:\DevOpsPlatform

mkdir backend
cd backend

npm init -y
```

Install packages:

```
npm install express cors dotenv pg bcrypt jsonwebtoken
npm install axios simple-git zod
npm install helmet express-rate-limit
```

Install development tools:

```
npm install --save-dev nodemon typescript tsx @types/node @types/express
```

### Step 4.2 — Create backend structure

```
backend/
│
├── src/
│   ├── config/
│   │   └── database.ts
│   │
│   ├── controllers/
│   │
│   ├── routes/
│   │
│   ├── middleware/
│   │
│   ├── services/
│   │
│   └── server.ts
│
├── .env
└── package.json
```

### Step 4.3 — Create Express server

File:

`backend/src/server.ts`

The server will:

1. Initialize Express.
2. Enable JSON requests.
3. Configure CORS.
4. Connect routes.
5. Start the API on port 5000.

Example:

```
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL
}));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "success",
    message: "DevOps Platform API is running"
  });
});

app.listen(5000, () => {
  console.log("Backend running on port 5000");
});
```

### Step 4.4 — Configure PostgreSQL

Create database:

```
CREATE DATABASE devops_platform;
```

Create a database connection file:

`backend/src/config/database.ts`

We will use the `pg` package and environment variables to connect to PostgreSQL.

### Step 4.5 — Create database schema

File:

`database/schema.sql`

Create the tables listed in Stage 2.

Add:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Created and updated timestamps.
- Appropriate indexes.

### Step 4.6 — Develop REST APIs

We will develop these API endpoints.

| Method | Endpoint | Function |
| --- | --- | --- |
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/users | List users |
| POST | /api/teams | Create team |
| GET | /api/teams | List teams |
| POST | /api/projects | Create project |
| GET | /api/projects | List projects |
| GET | /api/deployments | Deployment history |
| GET | /api/health | API health |

Use middleware to protect private endpoints.

**Testing:** Test the endpoints using Postman or the VS Code REST Client extension.

**Deliverable:** Working backend with PostgreSQL.

---

# Phase 5 — Project templates

## Stage 4: Create reusable project templates

We will create two project templates.

### Step 5.1 — Node.js template

Folder:

`templates/node-template`

Files:

```
node-template/
│
├── src/
│   └── server.js
│
├── tests/
│   └── health.test.js
│
├── package.json
├── Dockerfile
├── .dockerignore
└── README.md
```

The application should provide:

- GET `/health`
- GET `/api/info`
- A simple REST API.

### Step 5.2 — Python template

Folder:

`templates/python-template`

Files:

```
python-template/
│
├── app/
│   └── main.py
│
├── tests/
│   └── test_health.py
│
├── requirements.txt
├── Dockerfile
└── README.md
```

Use FastAPI.

The application should provide:

- GET `/health`
- GET `/api/info`

### Step 5.3 — Add template selection

In the React project creation page, display:

**Select application template**

**Node.js REST API**

Express application

**Python REST API**

FastAPI application

### Step 5.4 — Create project generator

Backend service:

`backend/src/services/projectGenerator.ts`

Its responsibilities:

1. Receive project name.
2. Receive template selection.
3. Validate project name.
4. Copy the selected template into a temporary directory.
5. Replace template placeholders.
6. Prepare generated files.
7. Return project information.

**Deliverable:** Two working reusable project templates.

---

# Phase 6 — Docker templates

## Stage 5: Create standardized Docker templates

Docker allows us to package applications with all required dependencies.

### Step 6.1 — Create Node.js Dockerfile

File:

`templates/node-template/Dockerfile`

Use:

- A supported Node.js LTS base image.
- A non-root user.
- Production dependency installation.
- Application port exposure.
- Health checking.

### Step 6.2 — Create Python Dockerfile

File:

`templates/python-template/Dockerfile`

Use:

- A supported Python base image.
- Dependency installation.
- Non-root execution.
- Application port configuration.
- Health checking.

### Step 6.3 — Create .dockerignore

Example:

```
node_modules
.git
.env
coverage
npm-debug.log
```

Create an equivalent Python version excluding:

```
__pycache__
.venv
.env
.git
.pytest_cache
```

### Step 6.4 — Build images

For Node.js:

```
docker build -t customer-api:v1 ./templates/node-template
```

For Python:

```
docker build -t inventory-api:v1 ./templates/python-template
```

### Step 6.5 — Run containers

```
docker run -d -p 3000:3000 --name customer-api customer-api:v1
```

Test in browser:

`http://localhost:3000/health`

Repeat for the Python application using its configured port.

**Deliverable:** Both applications running inside Docker containers.

---

# Phase 7 — CI pipelines

## Stage 6: Create standardized GitHub Actions CI templates

CI means Continuous Integration.

Whenever a developer pushes code, GitHub Actions should automatically:

1. Download the code.
2. Install dependencies.
3. Run tests.
4. Check code quality.
5. Build the application.
6. Report success or failure.

### Step 7.1 — Create GitHub repositories

Create a GitHub account if you do not already have one.

[GitHub](https://github.com/)

Create a repository named:

`devops-platform`

Later, the platform will create repositories automatically for the teams.

### Step 7.2 — Create workflow directories

Inside the application template:

```
.github/
└── workflows/
    └── ci.yml
```

### Step 7.3 — Node.js CI workflow

The workflow should:

- Run on push.
- Run on pull requests.
- Set up Node.js.
- Install dependencies.
- Execute automated tests.
- Check whether the application builds.

### Step 7.4 — Python CI workflow

The Python workflow should:

- Set up Python.
- Install requirements.
- Run pytest.
- Report test results.

### Step 7.5 — Test CI

1. Push the Node.js application to GitHub.
2. Open its Actions tab.
3. Check the workflow.
4. Confirm all steps pass.
5. Repeat for Python.

**Deliverable:** Reusable CI workflows for both application types.

---

# Phase 8 — CD templates

## Stage 7: Create standardized CD templates

CD means Continuous Delivery or Continuous Deployment.

Our CD process will publish the Docker image and update the deployment configuration.

### Step 8.1 — Configure GitHub Container Registry

We will use GHCR.

[GitHub Container Registry documentation](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

### Step 8.2 — Create image publishing workflow

The GitHub Actions workflow will:

1. Build Docker image.
2. Tag the image with the Git commit SHA.
3. Authenticate to GHCR using GitHub-provided credentials.
4. Push the image to GHCR.

### Step 8.3 — Create deployment workflow

The workflow will update the application's deployment configuration repository with the new image tag.

Argo CD will detect that change and synchronize Kubernetes.

We will use GitOps rather than allowing GitHub Actions to directly change production Kubernetes resources.

**Deliverable:** Automated image publishing and deployment configuration updates.

---

# Phase 9 — Terraform modules

## Stage 8: Create infrastructure as code

Terraform will automatically create AWS infrastructure.

### Step 9.1 — Install Terraform

[Terraform installation](https://developer.hashicorp.com/terraform/install)

Verify:

```
terraform --version
```

### Step 9.2 — Create Terraform folder

```
terraform/
│
├── modules/
│   ├── network/
│   ├── security/
│   └── eks/
│
└── environments/
    ├── staging/
    └── production/
```

### Step 9.3 — Create reusable modules

Network module:

- VPC.
- Public subnets.
- Private subnets.
- Route tables.
- Internet and NAT gateways where required.

Security module:

- Security groups.
- IAM policies and roles.

EKS module:

- Kubernetes cluster.
- Managed node groups.
- Cluster access configuration.

### Step 9.4 — Test Terraform

Run:

```
terraform init
```

Then:

```
terraform validate
```

Then:

```
terraform plan
```

Only execute `terraform apply` after reviewing the planned resources.

**Deliverable:** Reusable Terraform infrastructure modules.

---

# Phase 10 — Kubernetes templates and Helm

## Stage 9: Create Kubernetes configurations

### Step 10.1 — Install local Kubernetes

Install Docker Desktop and enable its Kubernetes feature, or use kind for a lightweight local Kubernetes cluster.

For this project, I recommend kind for repeatable local testing.

Install:

- kubectl
- kind
- Helm

Documentation:

- [kubectl](https://kubernetes.io/docs/tasks/tools/)
- [kind](https://kind.sigs.k8s.io/docs/user/quick-start/)
- [Helm](https://helm.sh/docs/intro/install/)

### Step 10.2 — Create Kubernetes namespace

We will create:

```
devops-system
team-alpha
team-beta
```

Later, we will create separate staging and production namespaces.

### Step 10.3 — Create deployment templates

For each application create:

- Deployment.
- Service.
- ConfigMap.
- Secret references.
- Resource requests and limits.
- Readiness probe.
- Liveness probe.

### Step 10.4 — Create Helm chart

Folder:

`helm/application`

Create:

```
application/
│
├── Chart.yaml
├── values.yaml
└── templates/
    ├── deployment.yaml
    ├── service.yaml
    ├── configmap.yaml
└── templates/
```

Use a single set of Helm templates with configurable values for different applications.

### Step 10.5 — Test locally

Run:

```
kubectl get nodes
```

Install the application:

```
helm install customer-api ./helm/application
```

Check:

```
kubectl get pods
kubectl get services
```

**Deliverable:** Reusable Kubernetes and Helm deployment templates.

---

# Phase 11 — AWS infrastructure

## Stage 10: Provision cloud infrastructure

We will deploy the platform to Amazon Web Services.

### Step 11.1 — Create AWS account

[AWS official website](https://aws.amazon.com/)

Configure:

- Billing alerts.
- MFA.
- Administrative access through IAM Identity Center or an appropriate IAM role.
- Least-privilege permissions.

Avoid using root credentials for deployment.

### Step 11.2 — Install AWS CLI

[AWS CLI installation](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)

Verify:

```
aws --version
```

### Step 11.3 — Configure AWS access

Configure credentials using an appropriate IAM Identity Center profile or role.

Verify:

```
aws sts get-caller-identity
```

### Step 11.4 — Provision infrastructure

Use Terraform to provision:

- VPC.
- Subnets.
- Internet gateway.
- Security groups.
- IAM roles.
- EKS cluster.
- Worker nodes.

For a student project, use a small cluster and enable only the infrastructure you need.

**Deliverable:** AWS infrastructure provisioned through Terraform.

---

# Phase 12 — Kubernetes on AWS

## Stage 11: Deploy Kubernetes

### Step 12.1 — Connect kubectl to AWS EKS

Use:

```
aws eks update-kubeconfig --region YOUR_REGION --name YOUR_CLUSTER
```

Replace the placeholders with your actual AWS region and cluster name.

### Step 12.2 — Verify connection

```
kubectl get nodes
```

You should see the Kubernetes worker nodes.

### Step 12.3 — Create namespaces

```
kubectl create namespace devops-system
kubectl create namespace team-alpha
kubectl create namespace team-beta
```

### Step 12.4 — Deploy a test application

Deploy the Node.js application to Team Alpha.

Deploy the Python application to Team Beta.

Verify:

```
kubectl get pods -A
```

**Deliverable:** Working EKS Kubernetes cluster with two team namespaces.

---

# Phase 13 — Argo CD

## Stage 12: Install Argo CD

Argo CD will continuously compare Git deployment configurations with the actual Kubernetes cluster.

### Step 13.1 — Install Argo CD

Follow the official installation instructions:

[Argo CD Getting Started](https://argo-cd.readthedocs.io/en/stable/getting_started/)

Install it in:

`argocd` namespace.

### Step 13.2 — Access Argo CD dashboard

Expose its server using port forwarding for initial testing.

```
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

Open:

`https://localhost:8080`

### Step 13.3 — Connect GitHub

Configure Argo CD with the deployment configuration repository.

Use a GitHub deploy key or another appropriately scoped credential.

### Step 13.4 — Create Argo CD applications

Create two applications:

- customer-management.
- inventory-management.

Configure:

- Git repository.
- Helm chart path.
- Destination cluster.
- Destination namespace.
- Automated synchronization.
- Pruning and self-healing where appropriate.

**Deliverable:** GitOps deployment through Argo CD.

---

# Part C — Automation and integrations

## Stage 13: Integrate GitHub with the developer portal

This is an important stage. We want our platform to communicate with GitHub automatically.

### Step 13.1 — Create a GitHub integration

Create a GitHub App for our platform.

[GitHub Developer Settings](https://github.com/settings/apps)

Configure:

- App name: DevOps Platform.
- Repository permissions: Contents (Read and Write).
- Repository permissions: Administration (Read and Write).
- Repository permissions: Actions (Read).
- Organization permissions as required if using an organization.

Use a GitHub App installation token rather than a permanent personal access token wherever possible.

### Step 13.2 — Configure backend environment variables

File:

`backend/.env`

Example:

```
PORT=5000
DATABASE_URL=postgresql://localhost:5432/devops_platform
FRONTEND_URL=http://localhost:5173

GITHUB_APP_ID=your_app_id
GITHUB_INSTALLATION_ID=your_installation_id
GITHUB_PRIVATE_KEY_PATH=./private-key.pem
```

Do not commit `.env` or private keys to GitHub.

### Step 13.3 — Create GitHub service

File:

`backend/src/services/githubService.ts`

Implement these functions:

```
createRepository()
pushProjectFiles()
getRepository()
getWorkflowStatus()
getRepositoryBranches()
```

The service will use GitHub's REST API.

Official documentation:

[GitHub REST API](https://docs.github.com/en/rest)

### Step 13.4 — Connect GitHub to the frontend

On the project details page, show:

- Repository name.
- Repository URL.
- Default branch.
- Latest commit.
- CI workflow status.
- GitHub Actions status.

### Step 13.5 — Test integration

1. Create a test project.
2. Ask the backend to create a GitHub repository.
3. Push application files.
4. Open the GitHub repository.
5. Verify that the files exist.
6. Check the Actions tab.

**Expected result:** A project created through our platform appears automatically in GitHub.

---

## Stage 14: Automate application creation

This stage connects the project templates, backend and GitHub integration.

### Step 14.1 — Create the project creation API

Endpoint:

```
POST /api/projects
```

The frontend will send:

```
{
  "name": "customer-management",
  "teamId": 1,
  "template": "node-template"
}
```

### Step 14.2 — Implement the automated workflow

File:

`backend/src/services/projectCreationService.ts`

Implement the following sequence:

```
Receive project details
        |
        v
Validate user permissions
        |
        v
Validate project name
        |
        v
Copy selected template
        |
        v
Replace placeholders
        |
        v
Create GitHub repository
        |
        v
Push generated files
        |
        v
Save project in PostgreSQL
        |
        v
Return repository information
```

Use a temporary workspace for generated files.

For reliability, implement project creation as a tracked job with statuses such as:

- Pending.
- Generating.
- Creating repository.
- Pushing files.
- Completed.
- Failed.

This prevents incomplete projects from appearing as successfully created.

### Step 14.3 — Add the project creation form

In React, create:

`frontend/src/pages/CreateProject.tsx`

The form should contain:

- Project name.
- Description.
- Team selection.
- Application template.
- Repository visibility.
- Environment selection.

### Step 14.4 — Test project creation

Create these projects:

| Team | Project | Template |
| --- | --- | --- |
| Alpha | Customer Management | Node.js |
| Beta | Inventory Management | Python |

Check that both repositories have been created successfully.

**Expected result:** A developer can create a complete GitHub project using one form.

---

## Stage 15: Automate Docker container builds

### Step 15.1 — Update GitHub Actions workflow

Create:

`.github/workflows/build.yml`

The workflow should:

1. Trigger when code is pushed.
2. Check out the source code.
3. Run application tests.
4. Build the Docker image.
5. Tag the image with the commit SHA.
6. Publish the image to GHCR.

### Step 15.2 — Configure GHCR

Use GitHub Actions permissions:

```
permissions:
  contents: read
  packages: write
```

Use GitHub's built-in `GITHUB_TOKEN` where possible.

The image naming convention should be:

```
ghcr.io/OWNER/customer-management:COMMIT_SHA
```

And:

```
ghcr.io/OWNER/inventory-management:COMMIT_SHA
```

### Step 15.3 — Configure image tags

Use:

- `latest` for a convenient development reference.
- Git commit SHA for immutable deployment identification.
- Release tags for versioned releases.

Deploy using the immutable SHA rather than relying on `latest`.

### Step 15.4 — Test automated building

1. Change application source code.
2. Commit the changes.
3. Push to GitHub.
4. Open Actions.
5. Check Docker build status.
6. Open GHCR.
7. Verify that the image is published.

**Expected result:** Every successful application build produces a Docker image in GHCR.

---

## Stage 16: Automate security scanning

We will use Trivy to scan Docker images.

### Step 16.1 — Install Trivy

[Trivy installation documentation](https://trivy.dev/latest/getting-started/installation/)

Verify:

```
trivy --version
```

### Step 16.2 — Scan a Docker image

Example:

```
trivy image customer-api:v1
```

This checks for known vulnerabilities in operating system packages and application dependencies.

### Step 16.3 — Add Trivy to GitHub Actions

Add a security scanning step after Docker image building and before publishing.

Example workflow step:

```
- name: Scan Docker image
  uses: aquasecurity/trivy-action@<PINNED_VERSION_OR_COMMIT_SHA>
  with:
    image-ref: customer-api:${{ github.sha }}
    format: table
    exit-code: '1'
    severity: CRITICAL,HIGH
```

Use a verified, pinned Trivy action release or commit SHA when implementing this workflow.

### Step 16.4 — Configure security policy

Our initial policy:

| Severity | Action |
| --- | --- |
| CRITICAL | Block publishing |
| HIGH | Block publishing |
| MEDIUM | Report |
| LOW | Report |

You can later introduce an approved exception process.

### Step 16.5 — Display security results

Create a Security page in React.

Show:

- Project name.
- Last scan date.
- Total vulnerabilities.
- Critical vulnerabilities.
- High vulnerabilities.
- Scan status.

Store scan results and their timestamps in PostgreSQL.

**Expected result:** Insecure container images are prevented from passing the release pipeline according to our security policy.

---

## Stage 17: Automate Kubernetes deployment

This is where all our previous components work together.

### Step 17.1 — Create a deployment configuration repository

Create a GitHub repository:

`devops-deployments`

Its structure:

```
devops-deployments/
│
├── customer-management/
│   └── values.yaml
│
├── inventory-management/
│   └── values.yaml
│
└── environments/
    ├── staging/
    └── production/
```

### Step 17.2 — Configure Helm values

For Customer Management:

```
replicaCount: 2

image:
  repository: ghcr.io/OWNER/customer-management
  tag: "COMMIT_SHA"

service:
  port: 3000
```

For Inventory Management, configure the Python application image and its actual listening port.

### Step 17.3 — Connect CI with deployment configuration

After the image passes testing and security scanning:

1. Publish the image.
2. Update the corresponding Helm values file.
3. Commit the new image SHA to the deployment repository.
4. Argo CD detects the change.
5. Argo CD synchronizes Kubernetes.
6. Kubernetes performs the rollout.

### Step 17.4 — Verify deployment

Execute:

```
kubectl get deployments -A
```

Check pods:

```
kubectl get pods -A
```

Check services:

```
kubectl get services -A
```

### Step 17.5 — Display deployment status

In the developer portal, create a deployment details page.

Show:

- Application name.
- Team.
- Image version.
- Environment.
- Deployment status.
- Deployment time.
- Argo CD synchronization status.

### Step 17.6 — Test automatic deployment

1. Modify Customer Management source code.
2. Push the changes.
3. Wait for CI.
4. Wait for Docker image publishing.
5. Check the deployment repository.
6. Check Argo CD.
7. Verify the new version is running.

**Expected result:** A GitHub push results in a new Kubernetes deployment without manually running `kubectl apply`.

---

# Part D — Monitoring, logging and security

## Stage 18: Implement Prometheus and Grafana

Prometheus collects metrics. Grafana displays them.

### Step 18.1 — Install Helm monitoring repository

Follow the current installation instructions for the Prometheus Community charts.

[Prometheus Community Helm Charts](https://github.com/prometheus-community/helm-charts)

### Step 18.2 — Install monitoring stack

We will use the `kube-prometheus-stack` Helm chart.

It includes:

- Prometheus.
- Grafana.
- Alertmanager.
- Kubernetes monitoring components.

### Step 18.3 — Verify Prometheus

Execute:

```
kubectl get pods -n monitoring
```

All monitoring pods should become ready.

### Step 18.4 — Access Grafana

Use port forwarding:

```
kubectl port-forward svc/kube-prometheus-stack-grafana -n monitoring 3000:80
```

Open:

`http://localhost:3000`

### Step 18.5 — Create dashboards

Create the following dashboards:

| Dashboard | Metrics |
| --- | --- |
| Kubernetes Cluster | CPU, memory and nodes |
| Application | Requests and response times |
| Team Alpha | Customer API health |
| Team Beta | Inventory API health |
| Platform | Deployment and infrastructure health |

### Step 18.6 — Configure alerts

Create alerts for:

- Application unavailable.
- High CPU usage.
- High memory usage.
- Pod restart count.
- Deployment failure.
- High request error rate.

For example, define a rule that triggers if CPU usage remains above a selected threshold for five minutes.

**Expected result:** Developers and administrators can monitor the health of their applications.

---

## Stage 19: Implement centralized logging

We will use:

- Loki: Log storage and querying.
- Grafana: Log visualization.
- Grafana Alloy: Log collection and forwarding.

### Step 19.1 — Install Loki

Follow:

[Loki Helm installation](https://grafana.com/docs/loki/latest/setup/install/helm/)

### Step 19.2 — Install Grafana Alloy

Follow:

[Grafana Alloy documentation](https://grafana.com/docs/alloy/latest/)

Configure Alloy to collect Kubernetes container logs and forward them to Loki.

### Step 19.3 — Configure Grafana

Add Loki as a Grafana data source.

### Step 19.4 — Create logging dashboards

Create views for:

- All application logs.
- Customer Management logs.
- Inventory Management logs.
- Error logs.
- Warning logs.
- Logs filtered by namespace.
- Logs filtered by application.

### Step 19.5 — Test logging

Generate an error in the Customer Management application.

Open Grafana Explore and search for the corresponding logs.

**Expected result:** Both development teams can access centralized logs according to their permissions.

---

## Stage 20: Implement role-based access control

We will implement RBAC at two levels:

1. Platform-level access in our React and Node.js application.
2. Kubernetes-level access for actual cluster resources.

### Step 20.1 — Create user roles

| Role | Access |
| --- | --- |
| Admin | Full platform management |
| Team Lead | Team projects and deployments |
| Developer | Assigned projects and permitted operations |

### Step 20.2 — Implement authentication

Create:

`backend/src/controllers/authController.ts`

Implement:

- User registration.
- Login.
- Password hashing.
- JWT generation.
- Token validation.

### Step 20.3 — Implement authorization middleware

Create:

`backend/src/middleware/authorize.ts`

Example:

```
Admin:
  Manage all users
  Manage all teams
  Manage all projects

Team Lead:
  Manage own team
  Manage own team's projects

Developer:
  View assigned projects
  Create permitted projects
  View permitted deployments
```

Do not rely on hiding frontend buttons alone. Every protected backend operation must check the user's identity, role and team/project ownership.

### Step 20.4 — Configure Kubernetes RBAC

Create:

- ServiceAccounts.
- Roles.
- RoleBindings.

Give each team access only to its permitted namespace resources.

Do not give ordinary developers cluster-admin access.

### Step 20.5 — Test permissions

Log in as:

- Administrator.
- Alpha Team Lead.
- Alpha Developer.
- Beta Developer.

Try accessing another team's resources.

The platform must deny unauthorized requests.

**Expected result:** Team Alpha cannot manage Team Beta's resources, and vice versa.

---

## Stage 21: Create staging and production environments

We will maintain two environments.

**Staging environment**

Testing

Used for testing new application versions before production.

- Staging namespaces.
- Staging Helm values.
- Staging deployments.
- Automated deployment.

---

**Production environment**

Live

Used for approved application versions.

- Production namespaces.
- Production Helm values.
- Production deployments.
- Approval-controlled releases.

### Step 21.1 — Create environment namespaces

```
kubectl create namespace staging
kubectl create namespace production
```

For stronger isolation, keep separate team namespaces within each environment, for example:

```
alpha-staging
beta-staging
alpha-production
beta-production
```

### Step 21.2 — Create Helm configuration

Create separate values files:

```
helm/application/
│
├── values.yaml
├── values-staging.yaml
└── values-production.yaml
```

Staging:

- Smaller replica count.
- Lower resource allocation.
- Automatic deployment after successful CI and security checks.

Production:

- Higher availability settings.
- Resource limits.
- Approved deployment process.
- Protected Git branches and release approvals.

### Step 21.3 — Configure Argo CD applications

Create separate Argo CD applications for staging and production.

### Step 21.4 — Configure release approval

A production deployment should require an authorized approval.

GitHub Environments can enforce this approval before the production deployment configuration is changed.

### Step 21.5 — Test environments

1. Push code.
2. Deploy to staging.
3. Test the application.
4. Approve the production release.
5. Update production configuration.
6. Verify the production deployment.

**Expected result:** A new application version can be tested in staging before being released to production.

---

# Part E — Multi-team implementation and testing

## Stage 22: Demonstrate two independent development teams

This is one of the most important FYP requirements. We must demonstrate that the platform supports multiple teams, not just multiple applications.

### Step 22.1 — Create Team Alpha

Through the developer portal:

1. Log in as Administrator.
2. Open Teams.
3. Click Create Team.
4. Enter Alpha Development Team.
5. Create a Team Lead.
6. Add two developers.

### Step 22.2 — Create Team Beta

Repeat the same process.

Create:

- Beta Development Team.
- One Team Lead.
- Two developers.

### Step 22.3 — Create Team Alpha project

Log in as Alpha Developer.

Create:

```
Project: Customer Management
Template: Node.js
Repository: customer-management
Namespace: alpha-staging
```

Verify:

- GitHub repository created.
- Docker image built.
- Security scan completed.
- Kubernetes deployment successful.
- Monitoring available.
- Logs available.

### Step 22.4 — Create Team Beta project

Log in as Beta Developer.

Create:

```
Project: Inventory Management
Template: Python
Repository: inventory-management
Namespace: beta-staging
```

Verify the same workflow.

### Step 22.5 — Test team isolation

Perform the following experiments:

| Experiment | Expected result |
| --- | --- |
| Alpha developer views Alpha project | Allowed |
| Alpha developer views Beta project | Denied |
| Beta developer views Beta project | Allowed |
| Beta developer modifies Alpha project | Denied |
| Alpha Team Lead manages Alpha members | Allowed |
| Alpha Team Lead manages Beta members | Denied |
| Administrator views both teams | Allowed |

### Step 22.6 — Create multi-team dashboard

Your dashboard should display:

- Total teams: 2.
- Total projects: 2.
- Total developers: 4.
- Successful deployments.
- Failed deployments.
- Team-wise resource usage.
- Team-wise project status.

**Deliverable:** Two independent development teams successfully using the same DevOps platform.

---

## Stage 23: Failure testing and reliability testing

A good FYP should not demonstrate only successful operations. We must also show how the platform handles failures.

We will perform at least 12 experiments.

### Step 23.1 — Application testing

| Test | How to perform | Expected result |
| --- | --- | --- |
| 1. Application crash | Stop application container | Kubernetes restarts it |
| 2. Invalid application port | Configure incorrect port | Health check fails |
| 3. Failed test | Introduce a failing unit test | CI pipeline fails |
| 4. Broken Docker build | Introduce invalid Dockerfile instruction | Image build fails |

### Step 23.2 — Security testing

| Test | How to perform | Expected result |
| --- | --- | --- |
| 5. Vulnerable image | Scan an intentionally vulnerable test image | Trivy reports vulnerabilities |
| 6. Unauthorized access | Access another team's API | HTTP 403 |
| 7. Invalid login | Enter incorrect password | Login rejected |
| 8. Missing token | Call protected API without JWT | HTTP 401 |

### Step 23.3 — Deployment testing

| Test | How to perform | Expected result |
| --- | --- | --- |
| 9. Incorrect image | Set an invalid image tag | Deployment does not become ready |
| 10. GitOps change | Modify Helm values in Git | Argo CD detects change |
| 11. Application rollback | Restore previous image version | Previous version becomes active |
| 12. Database unavailable | Stop PostgreSQL temporarily | Backend reports connection failure |

### Step 23.4 — Record test results

Create:

`docs/testing-report.md`

Use this format:

```
Test ID: TC-01

Test Name:
Application Crash Recovery

Initial Condition:
Application is running.

Action:
Delete the application pod.

Expected Result:
Kubernetes creates a replacement pod.

Actual Result:
Record observed result.

Status:
PASS / FAIL
```

### Step 23.5 — Demonstrate rollback

Use Helm or GitOps to revert to a previous working deployment configuration.

For example:

1. Deploy version 1.
2. Deploy version 2.
3. Introduce a failure in version 2.
4. Revert the deployment repository to version 1.
5. Wait for Argo CD synchronization.
6. Verify version 1 is running.

For GitOps deployments, reverting the desired configuration in Git is the preferred demonstration.

**Deliverable:** A documented test report showing successful recovery, failure detection and security enforcement.

---

# Part F — Documentation and final delivery

## Stage 24: Create the documentation portal

We will use MkDocs with the Material theme.

### Step 24.1 — Install MkDocs

We can install it in a dedicated Python virtual environment.

```
python -m venv docs-venv
```

Activate:

```
.\docs-venv\Scripts\Activate.ps1
```

Install:

```
pip install mkdocs-material
```

### Step 24.2 — Initialize documentation

From the main project folder:

```
mkdocs new docs-portal
```

### Step 24.3 — Create documentation sections

```
docs-portal/
│
├── docs/
│   ├── index.md
│   ├── installation.md
│   ├── architecture.md
│   ├── developer-guide.md
│   ├── project-creation.md
│   ├── docker-guide.md
│   ├── ci-cd-guide.md
│   ├── kubernetes-guide.md
│   ├── monitoring-guide.md
│   ├── security-guide.md
│   ├── troubleshooting.md
│   └── faq.md
│
└── mkdocs.yml
```

### Step 24.4 — Configure the theme

Configure `mkdocs.yml` to use the Material theme.

Add navigation for:

- Getting Started.
- Architecture.
- Developer Guide.
- Project Templates.
- CI/CD.
- Docker.
- Kubernetes.
- Security.
- Monitoring.
- Troubleshooting.

### Step 24.5 — Run documentation portal

```
mkdocs serve
```

Open:

`http://127.0.0.1:8000`

### Step 24.6 — Publish documentation

You can publish it using GitHub Pages or host it inside your platform.

**Deliverable:** A searchable documentation portal for developers and administrators.

---

## Stage 25: Create onboarding instructions for new developers

Our final requirement is to make the platform easy for a new developer to use.

### Step 25.1 — Create onboarding guide

File:

`docs-portal/docs/onboarding.md`

Include:

1. How to receive a platform account.
2. How to log in.
3. How to join a team.
4. How to create a project.
5. How to select a template.
6. How to access GitHub.
7. How to run an application locally.
8. How to push code.
9. How to view CI results.
10. How to view deployment status.
11. How to access monitoring.
12. How to view application logs.
13. How to report a problem.

### Step 25.2 — Demonstrate onboarding

Create a new test developer account.

Ask the developer to:

1. Log in.
2. Join a team.
3. Create a project.
4. Push a code change.
5. Observe the CI pipeline.
6. Observe the Docker image.
7. Check deployment status.
8. Open Grafana.
9. View application logs.

Record the entire process.

**Deliverable:** A new developer can use the platform without requiring manual configuration of the entire DevOps toolchain.

---

# Part G — Final project integration

At this point, all 25 tasks should have working implementations. Now we need to integrate everything into one coherent product.

## 1. Final developer portal screens

Your completed portal should contain the following screens.

**Dashboard**

Projects, teams and deployments

**Project Creation**

Templates and repository creation

**Deployment Management**

Pipeline and deployment status

**Monitoring**

Application and infrastructure metrics

**Team Management**

Users, teams and permissions

**Security**

Vulnerability scan results

## 2. Final project demonstration sequence

For your FYP evaluation, demonstrate the following complete scenario.

## Live demonstration scenario

1. **Administrator logs in**

   Shows the central dashboard and creates Alpha and Beta teams.
2. **Team Alpha creates an application**

   Creates Customer Management using the Node.js template.
3. **Team Beta creates an application**

   Creates Inventory Management using the Python template.
4. **GitHub repositories are generated**

   Show both repositories and their generated source code.
5. **CI pipelines execute**

   Show automated testing and successful workflow results.
6. **Docker images are built**

   Show the published images in GHCR.
7. **Trivy performs security scans**

   Show the vulnerability reports.
8. **Argo CD deploys applications**

   Show successful synchronization and Kubernetes pods.
9. **Prometheus and Grafana**

   Show CPU, memory and application metrics.
10. **Loki centralized logging**

    Show logs from both applications.
11. **Demonstrate team isolation**

    Show that Team Alpha cannot access Team Beta's protected resources.
12. **Demonstrate failure recovery**

    Break an application and show how the platform detects and handles the problem.

## 3. Final deliverables checklist

| Deliverable | Evidence to submit |
| --- | --- |
| Developer portal | React application |
| Project templates | Node.js and Python templates |
| Standard CI templates | GitHub Actions workflows |
| Docker templates | Dockerfiles |
| CD templates | Deployment workflows |
| Terraform modules | Infrastructure code |
| Kubernetes templates | YAML configurations |
| Helm charts | Reusable chart |
| Automated deployments | Argo CD |
| Monitoring | Prometheus and Grafana |
| Logging | Loki and Alloy |
| Security scanning | Trivy |
| Documentation portal | MkDocs |
| User management | Authentication and RBAC |
| Demonstration applications | Customer and Inventory APIs |
| Multi-team support | Alpha and Beta |
| Testing | Test report |
| Onboarding | Developer guide |

---

# Part H — Recommended implementation order and project management

## 1. Which parts should be completed first?

Although we have covered all 25 tasks, the actual implementation should follow this dependency order:

| Priority | Component | Completion condition |
| --- | --- | --- |
| 1 | React frontend | Portal opens and navigation works |
| 2 | Node.js backend | APIs work |
| 3 | PostgreSQL | Data is saved and retrieved |
| 4 | Authentication | Users can log in |
| 5 | Team management | Teams and members work |
| 6 | Project templates | Applications can be generated |
| 7 | GitHub integration | Repositories are created automatically |
| 8 | Docker | Both applications run in containers |
| 9 | GitHub Actions | CI pipelines pass |
| 10 | Trivy | Security scans work |
| 11 | Kubernetes | Applications deploy locally |
| 12 | Helm | Applications deploy using reusable charts |
| 13 | Argo CD | GitOps deployment works |
| 14 | AWS and Terraform | Cloud infrastructure works |
| 15 | Monitoring and logging | Metrics and logs are available |
| 16 | RBAC and environments | Teams are isolated |
| 17 | Documentation and testing | Final evaluation is ready |

## 2. Important cost considerations

AWS EKS, worker nodes, NAT gateways, load balancers and storage can generate charges even when you are not actively using your application.

My recommendation:

- Develop locally first.
- Use kind for local Kubernetes.
- Use Docker Desktop for containers.
- Use local PostgreSQL during initial development.
- Use AWS only when the local deployment pipeline is working.
- Provision a small AWS environment for the final demonstration.
- Destroy temporary cloud infrastructure when it is no longer needed.

Do not leave AWS infrastructure running unnecessarily.

## 3. What makes this an advanced FYP?

The most important contribution is not simply installing Docker, Kubernetes, Grafana and other tools.

It is developing a platform that integrates them into one automated system.

Your main research and engineering contribution will be:

1. Automated project provisioning.
2. Reusable software development templates.
3. Centralized CI/CD orchestration.
4. GitOps-based application deployment.
5. Multi-team resource isolation.
6. Integrated security scanning.
7. Centralized monitoring and logging.
8. Role-based platform administration.

These features distinguish your project from a conventional DevOps deployment demonstration.

---

# Part I — Overall project completion tracker

Use this tracker to manage the implementation.

**Project progress:** 0% — 0 of 19 implementation milestones completed

- [ ] **Requirements and architecture** — Tasks 1–2
- [ ] **Developer portal and backend** — Tasks 3 and supporting APIs
- [ ] **Project templates** — Task 4
- [ ] **Docker templates** — Task 5
- [ ] **CI/CD templates** — Tasks 6–7
- [ ] **Terraform modules** — Task 8
- [ ] **Kubernetes and Helm** — Task 9
- [ ] **AWS infrastructure** — Task 10
- [ ] **Kubernetes cloud deployment** — Task 11
- [ ] **Argo CD and GitHub** — Tasks 12–13
- [ ] **Automated project creation** — Task 14
- [ ] **Container builds and security** — Tasks 15–16
- [ ] **Automated deployment** — Task 17
- [ ] **Monitoring and logging** — Tasks 18–19
- [ ] **RBAC and environments** — Tasks 20–21
- [ ] **Multi-team demonstration** — Task 22
- [ ] **Failure testing** — Task 23
- [ ] **Documentation** — Task 24
- [ ] **Developer onboarding** — Task 25

# How we will work together

I recommend that we implement this project in small, verified steps.

For every implementation step, I will provide:

1. The exact folder in which to work.
2. The exact filename to create.
3. Complete source code, not incomplete snippets.
4. The PowerShell commands to execute.
5. Expected output.
6. Testing instructions.
7. Troubleshooting instructions.
8. The conditions that must be satisfied before proceeding.

**We will not move to the next step until the current step is working.**

One distinction: this guide provides the complete implementation roadmap. The actual source code for the entire platform will be developed and verified incrementally, rather than attempting to create hundreds of files in one go.

**Our starting point will be Phase 1, Step 1: installing and verifying the development environment on your Windows computer.**

---

If you want, I can:

- Continue with backend setup
- Explain project template implementation
- Detail CI pipeline configuration
