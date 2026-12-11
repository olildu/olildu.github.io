const Experience = () => {
  // Experience data: 'type' determines bento-grid spanning (e.g., 'wide' spans 2 columns)
  const experiences = [
    {
      year: "Jun 2026 — Now",
      role: "Software Engineering Intern",
      company: "Posha",
      location: "Bengaluru, India",
      description: <>Building the <strong>Flutter</strong> apps and <strong>TypeScript GraphQL</strong> backend for Posha's <strong>AI-powered cooking robot</strong>. Shrank the robot app by <strong>80 MB</strong>; measured from S3 access logs, each of ~750 robots now downloads <strong>29% less</strong> per over-the-air update. Fixed a production slowdown where uncancelled GraphQL calls saturated the connection pool, built an <strong>offline save queue</strong> with retries, and a <strong>streaming chat client</strong> for the AI cooking assistant.</>,
      type: "wide"
    },
    {
      year: "2024 — May 2026",
      role: "Software Development Intern",
      company: "Smollan India",
      location: "Remote",
      description: <>Built <strong>OneHub</strong>, a mission-critical platform for <strong>Google</strong> deployments globally. Engineered high-performance <strong>FastAPI</strong> backends with <strong>Redis</strong> caching, achieving a <strong>25% latency reduction</strong>, and optimized containerized services on <strong>GCP Cloud Run</strong> via CI/CD pipelines.</>,
      type: "wide"
    }
  ];

  return (
    <section id="experience" className="section" aria-labelledby="experience-heading">
      <h2 id="experience-heading" className="section__title">Experience</h2>
      <div className="bento-grid">
        {/* Render each experience as a bento-style card */}
        {experiences.map((exp, index) => (
          <article key={index} className={`bento-item bento-item--${exp.type}`}>
            <div className="bento-item__year">{exp.year}</div>
            <h3 className="bento-item__role">{exp.role}</h3>
            <p className="bento-item__company">
              {exp.company}{exp.location && <span className="bento-item__location"> · {exp.location}</span>}
            </p>
            <p className="bento-item__description">{exp.description}</p>
          </article>
        ))}
      </div>
    </section>
  );
};

export default Experience;
