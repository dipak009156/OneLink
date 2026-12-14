const fs = require('fs')
const path = require('path')
const handlebars = require('handlebars')

handlebars.registerHelper('eq', function (a, b) {
  return a === b
})

/**
 * Renders the resume HTML based on user data.
 * @param {Object} data - Aggregated data from resumeData service
 * @returns {string} Fully rendered HTML string
 */
const renderResume = (data) => {
  const templatePath = path.join(__dirname, '../templates/resume_stone.html')
  const templateHtml = fs.readFileSync(templatePath, 'utf8')
  const template = handlebars.compile(templateHtml)

  const { experience, projects, github, profile, user } = data

  const mainExperience = experience[0] || {}

  const mainEducation = {
    degree: mainExperience.degree || '',
    college: mainExperience.college || '',
    graduationYear: mainExperience.graduationYear || '',
    cgpa: mainExperience.cgpa || '',
  }

  let jobs = Array.isArray(mainExperience.workExperiences) ? mainExperience.workExperiences : []

  if (jobs.length === 0 && mainExperience.currentRole) {
    jobs = [{
      currentRole: mainExperience.currentRole,
      company: mainExperience.company,
      startDate: mainExperience.startDate,
      endDate: mainExperience.endDate,
      currentlyWorking: mainExperience.currentlyWorking,
      experienceType: mainExperience.experienceType,
      description: mainExperience.headline || '',
    }]
  }

  // Combine profile skills, GitHub languages, and project tags (deduplicated)
  const skillSet = new Set()
  if (Array.isArray(profile?.skills)) {
    profile.skills.forEach((s) => s && skillSet.add(String(s).trim()))
  }
  if (Array.isArray(github?.languages)) {
    github.languages.forEach((l) => l && skillSet.add(String(l).trim()))
  }
  if (Array.isArray(projects)) {
    projects.forEach((p) => {
      if (Array.isArray(p.tags)) {
        p.tags.forEach((t) => t && skillSet.add(String(t).trim()))
      }
    })
  }
  const allSkills = Array.from(skillSet).slice(0, 15)

  const displayProfile = {
    ...profile,
    name: profile?.name || user?.username || 'Developer',
    title: profile?.title || 'Software Developer',
  }

  const renderData = {
    ...data,
    profile: displayProfile,
    experience: {
      ...mainEducation,
      jobs,
    },
    skills: allSkills,
    hasSkills: allSkills.length > 0,
    hasJobs: jobs.length > 0,
    hasProjects: projects.length > 0,
    hasEducation: Boolean(mainEducation.degree || mainEducation.college),
    generatedDate: new Date().toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
  }

  return template(renderData)
}

module.exports = { renderResume }
