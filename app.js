// Automatically determine API URL based on environment
// For Vercel, it uses the root path implicitly (/api/jobs). 
// During local dev (e.g. standard file open), it might still hit localhost.
const apiUrl = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") && window.location.port !== ""
    ? `http://${window.location.hostname}:${window.location.port}/api/jobs`
    : "/api/jobs";

// On simple setups with different ports (Frontend on a live server vs backend on 8000), 
// we explicitly fallback to localhost 8000 for convenience if opened directly.
const finalApiUrl = (window.location.protocol === "file:") ? "http://127.0.0.1:8000/api/jobs" : apiUrl;

// Read Jobs
async function fetchJobs() {
    const container = document.getElementById('job-container');
    if (!container) return; // Exit early if we're on the post-job page

    try {
        const response = await fetch(finalApiUrl);
        if (!response.ok) throw new Error("Failed to fetch jobs");

        const jobs = await response.json();

        if (jobs.length === 0) {
            container.innerHTML = `<div class="loading">No open positions right now. Be the first to post one!</div>`;
            return;
        }

        container.innerHTML = ''; // clear loading state

        jobs.reverse().forEach((job, index) => {
            const card = document.createElement('div');
            card.className = 'job-card';
            // adding explicit animation delay for cascade effect
            card.style.animationDelay = `${index * 0.1}s`;

            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <h3>${escapeHTML(job.title)} <span style="font-size: 0.9em; color: var(--light-blue);">at ${escapeHTML(job.company_name)}</span></h3>
                    <button class="btn-delete" onclick="deleteJob(${job.id})" title="Delete Job">❌</button>
                </div>
                <div class="location">📍 ${escapeHTML(job.location)}</div>
                <p>${escapeHTML(job.description)}</p>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error("Error fetching jobs:", error);
        container.innerHTML = `<p style="color: #ff6b6b; padding: 2rem;">Could not load jobs. Ensure the backend is running and the MySQL database is properly connected.</p>`;
    }
}

// Write Jobs
const jobForm = document.getElementById('job-form');
if (jobForm) {
    jobForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const btn = document.getElementById('submit-btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = "Posting... <span class='shark-icon' style='font-size:1rem'>🦈</span>";
        btn.disabled = true;

        const newJob = {
            title: document.getElementById('title').value,
            company_name: document.getElementById('company_name').value,
            location: document.getElementById('location').value,
            description: document.getElementById('description').value
        };

        const postApiUrl = finalApiUrl.replace("/api/jobs", "/api/job/post");

        try {
            const response = await fetch(postApiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newJob)
            });

            if (!response.ok) throw new Error("Failed to create job");

            // UI Reset
            document.getElementById('job-form').reset();
            await fetchJobs();

            // Success indicator
            btn.innerHTML = "Success! ✨";
            btn.style.background = "linear-gradient(135deg, #06d6a0, #118ab2)";

            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.style.background = ""; // revert to CSS default
                btn.disabled = false;
            }, 2500);

        } catch (error) {
            console.error("Error creating job:", error);
            btn.innerHTML = "Oops, Error! ⚠️";
            btn.style.background = "linear-gradient(135deg, #ef476f, #d00000)";

            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.style.background = "";
                btn.disabled = false;
            }, 3000);
        }
    });
}

// HTML escaping helper
function escapeHTML(str) {
    if (!str) return "";
    return str.replace(/[&<>'"]/g,
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Initialization call
if (document.getElementById('job-container')) {
    fetchJobs();
}

// Delete Job
async function deleteJob(jobId) {
    if (!confirm("Are you sure you want to delete this job posting?")) return;

    try {
        const deleteUrl = finalApiUrl + '/' + jobId;
        const response = await fetch(deleteUrl, { method: 'DELETE' });

        if (!response.ok) throw new Error("Failed to delete job");

        // Refresh UI
        fetchJobs();
    } catch (error) {
        console.error("Error deleting job:", error);
        alert("Oops! Could not delete the job right now.");
    }
}
