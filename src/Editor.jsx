import { useState, useEffect } from "react";
import { LoginPage } from "./Auth";
import CustomCursor from "./CustomCursor.jsx";
import CertificateMedia from "./CertificateMedia.jsx";
import { PROFILE, SKILLS, PROJECTS, RESEARCH, CERTS, EXPERIENCE } from "./data";

const API_URL = import.meta.env.DEV ? 'http://localhost:3000' : '';

export default function Editor() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  
  // State for each section
  const [profile, setProfile] = useState(PROFILE);
  const [skills, setSkills] = useState(SKILLS);
  const [projects, setProjects] = useState(PROJECTS);
  const [research, setResearch] = useState(RESEARCH);
  const [certs, setCerts] = useState(CERTS);
  const [experience, setExperience] = useState(EXPERIENCE);
  
  useEffect(() => {
    checkAuth();
  }, []);
  
  const checkAuth = async () => {
    const token = localStorage.getItem("admin_token");
    
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/auth/verify`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        setIsAuthenticated(true);
        await loadData();
      } else {
        localStorage.removeItem("admin_token");
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem("admin_token");
    } finally {
      setLoading(false);
    }
  };
  
  const loadData = async () => {
    try {
      const token = localStorage.getItem("admin_token");
      const response = await fetch(`${API_URL}/api/portfolio`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProfile(data.profile || PROFILE);
        setSkills(data.skills || SKILLS);
        setProjects(data.projects || PROJECTS);
        setResearch(data.research || RESEARCH);
        setCerts(data.certs || CERTS);
        setExperience(data.experience || EXPERIENCE);
      }
    } catch (error) {
      console.error('Load error:', error);
    }
  };
  
  const handleSave = async () => {
    setSaving(true);
    setMessage("Saving...");
    
    try {
      const token = localStorage.getItem("admin_token");
      // Remove blank entries only when saving, not while typing
      const clean = (list = []) => list.map(t => t.trim()).filter(Boolean);
      const cleanTags = (items) => items.map(item => ({ ...item, tags: clean(item.tags) }));
      const portfolioData = {
        profile: { ...profile, roles: clean(profile.roles) },
        skills,
        projects: cleanTags(projects),
        research: cleanTags(research),
        certs: cleanTags(certs),
        experience: cleanTags(experience)
      };
      
      const response = await fetch(`${API_URL}/api/portfolio`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(portfolioData)
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save data');
      }
      
      const result = await response.json();
      setMessage(`✓ ${result.message}`);
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      console.error('Save error:', error);
      setMessage("✗ Error saving: " + error.message);
    } finally {
      setSaving(false);
    }
  };
  
  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    setIsAuthenticated(false);
  };
  
  let content;

  if (loading) {
    content = (
      <div className="editor-page">
        <div className="editor-loading">Loading...</div>
      </div>
    );
  } else if (!isAuthenticated) {
    content = <LoginPage onAuthenticated={setIsAuthenticated} />;
  } else {
    content = (
      <div className="admin-page">
        <div className="admin-header">
          <div>
            <h1>Portfolio Admin Panel</h1>
            <p>Edit your portfolio with no coding required</p>
          </div>
          <div className="admin-actions">
            <button className="btn" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : '💾 Save All Changes'}
            </button>
            <a href="/" className="btn f">🏠 View Portfolio</a>
            <button className="btn-small" onClick={handleLogout}>Logout</button>
          </div>
        </div>
        
        {message && (
          <div className={`admin-message ${message.startsWith('✗') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}
        
        <div className="admin-tabs">
          <button className={activeTab === "profile" ? "active" : ""} onClick={() => setActiveTab("profile")}>
            👤 Profile
          </button>
          <button className={activeTab === "skills" ? "active" : ""} onClick={() => setActiveTab("skills")}>
            🎯 Skills
          </button>
          <button className={activeTab === "projects" ? "active" : ""} onClick={() => setActiveTab("projects")}>
            🚀 Projects
          </button>
          <button className={activeTab === "research" ? "active" : ""} onClick={() => setActiveTab("research")}>
            🔬 Research
          </button>
          <button className={activeTab === "certs" ? "active" : ""} onClick={() => setActiveTab("certs")}>
            🏆 Certificates
          </button>
          <button className={activeTab === "experience" ? "active" : ""} onClick={() => setActiveTab("experience")}>
            💼 Experience
          </button>
        </div>
        
        <div className="admin-content">
          {activeTab === "profile" && <ProfileEditor profile={profile} setProfile={setProfile} />}
          {activeTab === "skills" && <SkillsEditor skills={skills} setSkills={setSkills} />}
          {activeTab === "projects" && <ProjectsEditor projects={projects} setProjects={setProjects} />}
          {activeTab === "research" && <ResearchEditor research={research} setResearch={setResearch} />}
          {activeTab === "certs" && <CertsEditor certs={certs} setCerts={setCerts} />}
          {activeTab === "experience" && <ExperienceEditor experience={experience} setExperience={setExperience} />}
        </div>
      </div>
    );
  }

  return (
    <>
      <CustomCursor />
      {content}
    </>
  );
}

// Profile Editor Component
function ProfileEditor({ profile, setProfile }) {
  return (
    <div className="admin-section">
      <h2>Profile Information</h2>
      
      <div className="form-group">
        <label>Full Name</label>
        <input
          type="text"
          value={profile.name}
          onChange={(e) => setProfile({...profile, name: e.target.value})}
          placeholder="Your full name"
        />
      </div>
      
      <div className="form-group">
        <label>Email</label>
        <input
          type="email"
          value={profile.email}
          onChange={(e) => setProfile({...profile, email: e.target.value})}
          placeholder="your@email.com"
        />
      </div>
      
      <div className="form-group">
        <label>Bio / Description</label>
        <textarea
          value={profile.bio}
          onChange={(e) => setProfile({...profile, bio: e.target.value})}
          placeholder="Tell visitors about yourself..."
          rows="4"
        />
      </div>
      
      <div className="form-group">
        <label>Roles (one per line)</label>
        <textarea
          value={profile.roles.join('\n')}
          onChange={(e) => setProfile({...profile, roles: e.target.value.split('\n')})}
          placeholder="AI/ML Engineer&#10;NLP Enthusiast&#10;Computer Vision Builder"
          rows={Math.max(5, profile.roles.length + 1)}
        />
      </div>
      
      <div className="form-group">
        <label>Profile Image URL</label>
        <input
          type="text"
          value={profile.profileImage}
          onChange={(e) => setProfile({...profile, profileImage: e.target.value})}
          placeholder="https://... or /profile.jpg"
        />
        {profile.profileImage && (
          <div className="image-preview">
            <img src={profile.profileImage} alt="Profile preview" />
          </div>
        )}
      </div>
      
      <div className="form-group">
        <label>GitHub URL</label>
        <input
          type="text"
          value={profile.github}
          onChange={(e) => setProfile({...profile, github: e.target.value})}
          placeholder="https://github.com/username"
        />
      </div>
      
      <div className="form-group">
        <label>LinkedIn URL</label>
        <input
          type="text"
          value={profile.linkedin}
          onChange={(e) => setProfile({...profile, linkedin: e.target.value})}
          placeholder="https://linkedin.com/in/username"
        />
      </div>
    </div>
  );
}

// Skills Editor Component
function SkillsEditor({ skills, setSkills }) {
  const addCategory = () => {
    const name = prompt("Enter category name (e.g., 'Programming'):");
    if (name) {
      setSkills({...skills, [name]: []});
    }
  };
  
  const addSkill = (category) => {
    const name = prompt("Enter skill name:");
    if (name) {
      const level = parseInt(prompt("Enter skill level (1-5):", "3"));
      setSkills({
        ...skills,
        [category]: [...skills[category], [name, level]]
      });
    }
  };
  
  const removeSkill = (category, index) => {
    if (confirm("Remove this skill?")) {
      const newSkills = {...skills};
      newSkills[category] = newSkills[category].filter((_, i) => i !== index);
      setSkills(newSkills);
    }
  };
  
  const updateSkill = (category, index, name, level) => {
    const newSkills = {...skills};
    newSkills[category][index] = [name, level];
    setSkills(newSkills);
  };
  
  return (
    <div className="admin-section">
      <div className="section-header">
        <h2>Skills</h2>
        <button className="btn-add" onClick={addCategory}>+ Add Category</button>
      </div>
      
      {Object.entries(skills).map(([category, skillList]) => (
        <div key={category} className="skill-category">
          <h3>{category}</h3>
          <button className="btn-add-small" onClick={() => addSkill(category)}>+ Add Skill</button>
          
          {skillList.map((skill, index) => (
            <div key={index} className="skill-item">
              <input
                type="text"
                value={skill[0]}
                onChange={(e) => updateSkill(category, index, e.target.value, skill[1])}
                placeholder="Skill name"
              />
              <div className="skill-level">
                <label>Level:</label>
                <select
                  value={skill[1]}
                  onChange={(e) => updateSkill(category, index, skill[0], parseInt(e.target.value))}
                >
                  <option value="1">1 - Beginner</option>
                  <option value="2">2 - Elementary</option>
                  <option value="3">3 - Intermediate</option>
                  <option value="4">4 - Advanced</option>
                  <option value="5">5 - Expert</option>
                </select>
              </div>
              <button className="btn-remove" onClick={() => removeSkill(category, index)}>✕</button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// Projects Editor Component
function ProjectsEditor({ projects, setProjects }) {
  const addProject = () => {
    setProjects([...projects, {
      title: "",
      date: "",
      desc: "",
      tags: [],
      link: "",
      youtube: "",
      slides: "",
      docs: ""
    }]);
  };
  
  const updateProject = (index, field, value) => {
    const newProjects = [...projects];
    if (field === "tags") {
      newProjects[index][field] = value.split(',');
    } else {
      newProjects[index][field] = value;
    }
    setProjects(newProjects);
  };
  
  const removeProject = (index) => {
    if (confirm("Remove this project?")) {
      setProjects(projects.filter((_, i) => i !== index));
    }
  };
  
  return (
    <div className="admin-section">
      <div className="section-header">
        <h2>Projects</h2>
        <button className="btn-add" onClick={addProject}>+ Add Project</button>
      </div>
      
      {projects.map((project, index) => (
        <div key={index} className="project-item">
          <div className="item-header">
            <h3>Project {index + 1}</h3>
            <button className="btn-remove" onClick={() => removeProject(index)}>✕ Remove</button>
          </div>
          
          <div className="form-group">
            <label>Project Title</label>
            <input
              type="text"
              value={project.title}
              onChange={(e) => updateProject(index, 'title', e.target.value)}
              placeholder="Project name"
            />
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <input
              type="text"
              value={project.date}
              onChange={(e) => updateProject(index, 'date', e.target.value)}
              placeholder="Jan 2024 - Mar 2024"
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={project.desc}
              onChange={(e) => updateProject(index, 'desc', e.target.value)}
              placeholder="Describe your project..."
              rows="3"
            />
          </div>
          
          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input
              type="text"
              value={project.tags.join(',')}
              onChange={(e) => updateProject(index, 'tags', e.target.value)}
              placeholder="React, Node.js, MongoDB"
            />
          </div>
          
          <div className="form-group">
            <label>GitHub Link</label>
            <input
              type="text"
              value={project.link}
              onChange={(e) => updateProject(index, 'link', e.target.value)}
              placeholder="https://github.com/username/repo"
            />
          </div>
          
          <div className="form-group">
            <label>📹 YouTube Video URL (optional)</label>
            <input
              type="text"
              value={project.youtube || ""}
              onChange={(e) => updateProject(index, 'youtube', e.target.value)}
              placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
            />
            <small>Video will be embedded below project description</small>
          </div>
          
          <div className="form-group">
            <label>📊 Google Slides URL (optional)</label>
            <input
              type="text"
              value={project.slides || ""}
              onChange={(e) => updateProject(index, 'slides', e.target.value)}
              placeholder="https://docs.google.com/presentation/d/SLIDE_ID/edit"
            />
            <small>Slides will be embedded below project description</small>
          </div>
          
          <div className="form-group">
            <label>📄 PDF/Docs URL (optional)</label>
            <input
              type="text"
              value={project.docs || ""}
              onChange={(e) => updateProject(index, 'docs', e.target.value)}
              placeholder="https://docs.google.com/document/d/DOC_ID or PDF URL"
            />
            <small>Document will be embedded below project description</small>
          </div>
        </div>
      ))}
    </div>
  );
}

// Research Editor Component
function ResearchEditor({ research, setResearch }) {
  const addResearch = () => {
    setResearch([...research, {
      title: "",
      date: "",
      desc: "",
      tags: []
    }]);
  };
  
  const updateResearch = (index, field, value) => {
    const newResearch = [...research];
    if (field === "tags") {
      newResearch[index][field] = value.split(',');
    } else {
      newResearch[index][field] = value;
    }
    setResearch(newResearch);
  };
  
  const removeResearch = (index) => {
    if (confirm("Remove this research entry?")) {
      setResearch(research.filter((_, i) => i !== index));
    }
  };
  
  return (
    <div className="admin-section">
      <div className="section-header">
        <h2>Research</h2>
        <button className="btn-add" onClick={addResearch}>+ Add Research</button>
      </div>
      
      {research.map((item, index) => (
        <div key={index} className="project-item">
          <div className="item-header">
            <h3>Research {index + 1}</h3>
            <button className="btn-remove" onClick={() => removeResearch(index)}>✕ Remove</button>
          </div>
          
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              value={item.title}
              onChange={(e) => updateResearch(index, 'title', e.target.value)}
              placeholder="Research title"
            />
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <input
              type="text"
              value={item.date}
              onChange={(e) => updateResearch(index, 'date', e.target.value)}
              placeholder="Ongoing / 2024"
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={item.desc}
              onChange={(e) => updateResearch(index, 'desc', e.target.value)}
              placeholder="Describe your research..."
              rows="3"
            />
          </div>
          
          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input
              type="text"
              value={item.tags.join(',')}
              onChange={(e) => updateResearch(index, 'tags', e.target.value)}
              placeholder="AI, ML, NLP"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// Certificates Editor Component
const MAX_CERT_FILE_BYTES = 15 * 1024 * 1024;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function CertsEditor({ certs, setCerts }) {
  const [uploadingIndex, setUploadingIndex] = useState(null);
  const [uploadErrors, setUploadErrors] = useState({});

  const addCert = () => {
    setCerts([...certs, {
      title: "",
      date: "",
      desc: "",
      tags: [],
      file: ""
    }]);
  };
  
  const updateCert = (index, field, value) => {
    setCerts((prev) => prev.map((item, i) => {
      if (i !== index) return item;
      if (field === "tags") {
        return {
          ...item,
          tags: value.split(',')
        };
      }
      return { ...item, [field]: value };
    }));
  };
  
  const removeCert = (index) => {
    if (confirm("Remove this certificate?")) {
      setCerts(certs.filter((_, i) => i !== index));
    }
  };

  const handleFileUpload = async (index, event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadErrors((prev) => ({ ...prev, [index]: "" }));

    if (file.size > MAX_CERT_FILE_BYTES) {
      setUploadErrors((prev) => ({ ...prev, [index]: "File exceeds the 15 MB size limit." }));
      return;
    }

    setUploadingIndex(index);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const token = localStorage.getItem("admin_token");
      const response = await fetch(`${API_URL}/api/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          filename: file.name,
          data: dataUrl
        })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Upload failed');
      }

      updateCert(index, 'file', result.url);
    } catch (error) {
      console.error('Certificate upload error:', error);
      setUploadErrors((prev) => ({ ...prev, [index]: error.message || 'Upload failed' }));
    } finally {
      setUploadingIndex(null);
    }
  };
  
  return (
    <div className="admin-section">
      <div className="section-header">
        <h2>Certificates</h2>
        <button className="btn-add" onClick={addCert}>+ Add Certificate</button>
      </div>
      
      {certs.map((cert, index) => (
        <div key={index} className="project-item">
          <div className="item-header">
            <h3>Certificate {index + 1}</h3>
            <button className="btn-remove" onClick={() => removeCert(index)}>✕ Remove</button>
          </div>
          
          <div className="form-group">
            <label>Certificate Title</label>
            <input
              type="text"
              value={cert.title}
              onChange={(e) => updateCert(index, 'title', e.target.value)}
              placeholder="Certificate name"
            />
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <input
              type="text"
              value={cert.date}
              onChange={(e) => updateCert(index, 'date', e.target.value)}
              placeholder="Completed / In progress"
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={cert.desc}
              onChange={(e) => updateCert(index, 'desc', e.target.value)}
              placeholder="Certificate details..."
              rows="3"
            />
          </div>
          
          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input
              type="text"
              value={(cert.tags || []).join(',')}
              onChange={(e) => updateCert(index, 'tags', e.target.value)}
              placeholder="ML, AI, Certification"
            />
          </div>

          <div className="form-group">
            <label>📜 Certificate Image / PDF / Docs (optional)</label>
            <div className="file-upload-row">
              <label className="file-upload-btn">
                {uploadingIndex === index ? "Uploading..." : "📎 Upload File"}
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.odt,.rtf,.txt"
                  onChange={(e) => handleFileUpload(index, e)}
                  disabled={uploadingIndex === index}
                />
              </label>
              <input
                type="text"
                value={cert.file || ""}
                onChange={(e) => updateCert(index, 'file', e.target.value)}
                placeholder="Or paste image, PDF, or Google Docs/Drive URL (optional)"
              />
              {cert.file && (
                <button
                  type="button"
                  className="btn-remove"
                  onClick={() => updateCert(index, 'file', '')}
                >
                  ✕ Clear
                </button>
              )}
            </div>
            <small>Optional — upload an image (PNG/JPG/WEBP), PDF, or document (DOC/DOCX/TXT), or paste a URL.</small>
            {uploadErrors[index] && (
              <div className="upload-error">{uploadErrors[index]}</div>
            )}
            {cert.file && (
              <div className="cert-preview">
                <CertificateMedia
                  url={cert.file}
                  title={cert.title || `Certificate ${index + 1}`}
                  compact
                />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// Experience Editor Component
function ExperienceEditor({ experience, setExperience }) {
  const addExperience = () => {
    setExperience([...experience, {
      title: "",
      date: "",
      desc: "",
      tags: []
    }]);
  };
  
  const updateExperience = (index, field, value) => {
    const newExp = [...experience];
    if (field === "tags") {
      newExp[index][field] = value.split(',');
    } else {
      newExp[index][field] = value;
    }
    setExperience(newExp);
  };
  
  const removeExperience = (index) => {
    if (confirm("Remove this experience?")) {
      setExperience(experience.filter((_, i) => i !== index));
    }
  };
  
  return (
    <div className="admin-section">
      <div className="section-header">
        <h2>Experience</h2>
        <button className="btn-add" onClick={addExperience}>+ Add Experience</button>
      </div>
      
      {experience.length === 0 && (
        <div className="empty-state">
          <p>No experience entries yet. Click "Add Experience" to create one.</p>
        </div>
      )}
      
      {experience.map((exp, index) => (
        <div key={index} className="project-item">
          <div className="item-header">
            <h3>Experience {index + 1}</h3>
            <button className="btn-remove" onClick={() => removeExperience(index)}>✕ Remove</button>
          </div>
          
          <div className="form-group">
            <label>Job Title / Position</label>
            <input
              type="text"
              value={exp.title}
              onChange={(e) => updateExperience(index, 'title', e.target.value)}
              placeholder="Software Engineer at Company"
            />
          </div>
          
          <div className="form-group">
            <label>Date</label>
            <input
              type="text"
              value={exp.date}
              onChange={(e) => updateExperience(index, 'date', e.target.value)}
              placeholder="Jan 2023 - Present"
            />
          </div>
          
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={exp.desc}
              onChange={(e) => updateExperience(index, 'desc', e.target.value)}
              placeholder="Describe your responsibilities and achievements..."
              rows="3"
            />
          </div>
          
          <div className="form-group">
            <label>Technologies (comma separated)</label>
            <input
              type="text"
              value={exp.tags.join(',')}
              onChange={(e) => updateExperience(index, 'tags', e.target.value)}
              placeholder="React, Python, AWS"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
