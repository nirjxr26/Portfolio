export interface Project {
  title: string
  description: string
  href: string
  page?: string
}

export const projects: Project[] = [
  {
    title: "Bastion",
    description:
      "Bastion was specifically made because I wanted to understand how an IAM system works. It is a self-hosted identity & access platform with auth, policy enforcement, MFA, session control and audit logging, backed by an MLOps pipeline for real-time threat detection and automated model retraining, alongside a complete DevSecOps pipeline.",
    href: "https://github.com/nirjxr26/Bastion",
    page: "/projects/bastion",
  },
  {
    title: "Trace",
    description:
      "Trace is a local-first TUI forensic tool for data imaging and retrieval, currently in development, and also my master's project. Evidence is only as useful as the record of who handled it, when, where and why. In our research we did not find a tool that keeps that record in one place with a tamper-evident audit trail, and that is the gap we want to fill.",
    href: "https://github.com/nirjxr26/Trace",
    page: "/projects/trace",
  },
  {
    title: "HookDrop",
    description:
      "A mock webhook receiver in Go, built to understand CI/CD pipelines, GitOps and AWS, and kept small on purpose. POST to a bucket URL and it catches, stores and streams the request live, under 35 ms. The real work is the pipeline around it: ECR, Trivy, Cosign, ArgoCD and OpenTelemetry.",
    href: "https://github.com/nirjxr26/HookDrop",
    page: "/projects/hookdrop",
  },
  {
    title: "Kost",
    description:
      "Finds over-provisioned Kubernetes workloads and gives you the command to fix them. It runs as a single pod, with no database and a small built-in dashboard. Waste is detected against a $5/month threshold, with right-sizing and Slack alerts. The image is about 25 MB, written in Go.",
    href: "https://github.com/nirjxr26/Kost",
    page: "/projects/kost",
  },
  {
    title: "Parapet",
    description:
      "Parapet is a Rust tool that checks your built static site for broken anchors, dead sitemap URLs and CSP hash mismatches, without needing a browser.",
    href: "https://github.com/nirjxr26/parapet",
    page: "/projects/parapet",
  },
  {
    title: "Canopy",
    description:
      "It was summer vacation and I had a whole bunch of AI credits left, so I vibe-coded this app for any future project that might need it, and it is here for anyone to use. Canopy is a self-hosted authentication platform with Argon2id password hashing, encrypted MFA, session control and no per-user pricing.",
    href: "https://github.com/nirjxr26/canopy",
  },
  {
    title: "VaultLock",
    description:
      "VaultLock is my first and foremost project, which took around 2 months to build. It is an offline desktop password manager in Python with a QML interface, asynchronous logo fetching, AES-256 encryption, no cloud sync and no external servers, so credentials stay on your machine.",
    href: "https://github.com/nirjxr26/VaultLock-Password-Manager",
  },
  {
    title: "SmartFlow",
    description:
      "SmartFlow was my bachelor's last-semester project, made with one of my fellow team members. It brings task workflows, approval pipelines and system resource insights into one operations dashboard, so the work, the approvals and the state of the system are in one place.",
    href: "https://github.com/nirjxr26/SmartFlow",
  },
  {
    title: "DeployLens",
    description:
      "Connects GitHub Actions and AWS CodeDeploy on a single timeline, so you can see what a commit did on both sides. The two do not talk to each other, so without it you check both and match them up yourself. DeployLens does that matching.",
    href: "https://github.com/nirjxr26/DeployLens",
  },
  {
    title: "BlamLess",
    description:
      "Distinguishes code failures from GitHub infrastructure failures and retries automatically when GitHub is responsible. A failed workflow is sometimes your code and sometimes GitHub, and only the first needs you. BlamLess works out which it is, so a GitHub-side failure is retried without you opening the log.",
    href: "https://github.com/nirjxr26/Blamless",
  },
]

export const projectAnchor = (project: Project): string =>
  project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
