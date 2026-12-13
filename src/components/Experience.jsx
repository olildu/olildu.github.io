const Experience = () => {
  // Experience data: 'type' determines bento-grid spanning (e.g., 'wide' spans 2 columns)
  const experiences = [
    {
      year: "Jun 2026 — Now",
      role: "Software Engineering Intern",
      company: "Posha",
      location: "Bengaluru, India",
      description: <>Working across Posha's <strong>TypeScript GraphQL</strong> API, a <strong>Java</strong> service and the <strong>Flutter</strong> apps for an AI-powered cooking robot. Fixed a production slowdown where uncancelled GraphQL calls saturated the connection pool, replaced <strong>8 app-start calls with 2</strong>, and built an <strong>offline retry queue</strong> so saves survive flaky networks. Measured from S3 access logs that a shared asset package cuts each of ~750 robots' over-the-air updates by <strong>29%</strong>.</>,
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
