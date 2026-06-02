// Configuration
const API_BASE = 'http://localhost:8000';

// DOM Elements
const auditForm = document.getElementById('auditForm');
const formMessage = document.getElementById('formMessage');
const resultsSection = document.getElementById('resultsSection');
const loadingSpinner = document.getElementById('loadingSpinner');
const debugToggle = document.getElementById('debugToggle');
const debugContent = document.getElementById('debugContent');

// Event Listeners
auditForm.addEventListener('submit', handleAuditSubmit);
debugToggle.addEventListener('click', toggleDebugInfo);

/**
 * Handle audit form submission
 */
async function handleAuditSubmit(e) {
    e.preventDefault();
    
    const url = document.getElementById('websiteUrl').value;
    const socialUrlsInput = document.getElementById('socialUrls').value;
    
    // Parse social URLs
    const social_urls = socialUrlsInput
        ? socialUrlsInput.split(',').map(u => u.trim()).filter(u => u)
        : [];
    
    // Show loading state
    auditForm.style.display = 'none';
    loadingSpinner.style.display = 'block';
    formMessage.className = 'message';
    formMessage.textContent = '';
    
    try {
        // Create audit
        const auditResponse = await fetch(`${API_BASE}/audit`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                url: url,
                social_urls: social_urls
            })
        });
        
        if (!auditResponse.ok) {
            throw new Error(`HTTP ${auditResponse.status}: ${auditResponse.statusText}`);
        }
        
        const auditData = await auditResponse.json();
        
        // Hide loading and display results
        loadingSpinner.style.display = 'none';
        displayAuditResults(auditData);
        resultsSection.style.display = 'block';
        
        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('Audit error:', error);
        loadingSpinner.style.display = 'none';
        auditForm.style.display = 'block';
        formMessage.className = 'message error';
        formMessage.textContent = `Error: ${error.message}`;
    }
}

/**
 * Display audit results
 */
function displayAuditResults(data) {
    // Basic info
    document.getElementById('scoreValue').textContent = Math.round(data.scores?.overall || data.findings?.split('Score:')[1]?.split('/')[0] || 0);
    document.getElementById('statusValue').textContent = data.status || 'completed';
    document.getElementById('urlValue').textContent = data.url;
    document.getElementById('auditIdValue').textContent = data.audit_id;
    
    // Download links
    if (data.report_pdf_url) {
        const pdfLink = document.getElementById('pdfLink');
        pdfLink.href = `${API_BASE}${data.report_pdf_url}`;
        pdfLink.style.display = 'inline-block';
    }
    
    if (data.deck_url) {
        const pptxLink = document.getElementById('pptxLink');
        pptxLink.href = `${API_BASE}${data.deck_url}`;
        pptxLink.style.display = 'inline-block';
    }
    
    // Detailed scores
    displayScores(data.scores || {});
    
    // Findings
    displayFindings(
        data.strengths || [],
        data.issues || [],
        data.recommendations || [],
        data.priority_actions || []
    );
    
    // Social analysis
    if (data.social_analysis && Object.keys(data.social_analysis).length > 0) {
        displaySocialAnalysis(data.social_analysis);
    }
    
    // Summary
    document.getElementById('summaryContent').textContent = data.findings || 'No summary available';
    
    // Debug info
    document.getElementById('debugContent').textContent = JSON.stringify(data, null, 2);
}

/**
 * Display scores grid
 */
function displayScores(scores) {
    const scoresGrid = document.getElementById('scoresGrid');
    scoresGrid.innerHTML = '';
    
    const scoreKeys = ['seo', 'geo', 'aeo', 'llmo', 'social', 'competitor_benchmark', 'validation', 'overall'];
    
    scoreKeys.forEach(key => {
        if (scores[key] !== undefined) {
            const value = Math.round(scores[key]);
            const card = document.createElement('div');
            card.className = 'score-card-small';
            card.innerHTML = `
                <div class="label">${formatLabel(key)}</div>
                <div class="value">${value}</div>
            `;
            scoresGrid.appendChild(card);
        }
    });
}

/**
 * Display findings
 */
function displayFindings(strengths, issues, recommendations, priorityActions) {
    // Strengths
    const strengthsList = document.getElementById('strengthsList');
    if (strengths && strengths.length > 0) {
        strengthsList.innerHTML = strengths
            .map(s => `<li>${escapeHtml(s)}</li>`)
            .join('');
    }
    
    // Issues
    const issuesList = document.getElementById('issuesList');
    if (issues && issues.length > 0) {
        issuesList.innerHTML = issues
            .map(i => {
                const text = typeof i === 'string' ? i : (i.title || i.issue || JSON.stringify(i));
                return `<li>${escapeHtml(text)}</li>`;
            })
            .join('');
    }
    
    // Recommendations
    const recommendationsList = document.getElementById('recommendationsList');
    if (recommendations && recommendations.length > 0) {
        recommendationsList.innerHTML = recommendations
            .map(r => `<li>${escapeHtml(r)}</li>`)
            .join('');
    }
    
    // Priority Actions
    const actionsList = document.getElementById('actionsList');
    if (priorityActions && priorityActions.length > 0) {
        actionsList.innerHTML = priorityActions
            .map(a => `<li>${escapeHtml(a)}</li>`)
            .join('');
    }
}

/**
 * Display social media analysis
 */
function displaySocialAnalysis(socialAnalysis) {
    const socialSection = document.getElementById('socialSection');
    const socialContent = document.getElementById('socialContent');
    
    let html = '<div class="social-grid">';
    
    for (const [platform, data] of Object.entries(socialAnalysis)) {
        if (data && typeof data === 'object') {
            html += `
                <div class="social-card">
                    <h4>${platform.toUpperCase()}</h4>
                    <p><strong>Found:</strong> ${data.found ? '✓ Yes' : '✗ No'}</p>
                    ${data.url ? `<p><strong>URL:</strong> <a href="${escapeHtml(data.url)}" target="_blank">${escapeHtml(data.url)}</a></p>` : ''}
                    ${data.followers ? `<p><strong>Followers:</strong> ${data.followers}</p>` : ''}
                    ${data.posts ? `<p><strong>Posts:</strong> ${data.posts}</p>` : ''}
                </div>
            `;
        }
    }
    
    html += '</div>';
    socialContent.innerHTML = html;
    socialSection.style.display = 'block';
}

/**
 * Toggle debug info visibility
 */
function toggleDebugInfo() {
    if (debugContent.style.display === 'none') {
        debugContent.style.display = 'block';
        debugToggle.textContent = 'Hide Debug Data';
    } else {
        debugContent.style.display = 'none';
        debugToggle.textContent = 'Show Debug Data';
    }
}

/**
 * Reset form and hide results
 */
function resetForm() {
    auditForm.reset();
    resultsSection.style.display = 'none';
    auditForm.style.display = 'block';
    loadingSpinner.style.display = 'none';
    formMessage.className = 'message';
    formMessage.textContent = '';
    document.getElementById('websiteUrl').focus();
}

/**
 * Utility: Format label text
 */
function formatLabel(text) {
    return text
        .replace(/_/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

/**
 * Utility: Escape HTML
 */
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('AI Visibility Audit UI loaded');
    document.getElementById('websiteUrl').focus();
});
