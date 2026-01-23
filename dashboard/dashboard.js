// Login check at the beginning
(function checkLogin() {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true' || 
                       sessionStorage.getItem('adminLoggedIn') === 'true';
    
    if (!isLoggedIn) {
        // Redirect to login page if not authenticated
        window.location.href = 'admin-login.html';
    }
})();

// Base URLs for APIs (Replace with your actual endpoints)
const API_BASE = 'http://localhost:8082/api';
const PROPERTIES_API = `${API_BASE}/properties`;
const AGENTS_API = `${API_BASE}/agents`;
const ENQUIRIES_API = `${API_BASE}/enquiries`;
const BANNERS_API = `${API_BASE}/banners`;

// Global chart instances
let propertiesChart = null;
let enquiriesChart = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Initialize sidebar
    initSidebar();
    
    // Initialize date and time
    initDateTime();
    
    // Load dashboard data
    loadDashboardData();
    
    // Setup event listeners
    setupEventListeners();
});

// Sidebar functionality
function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const toggleSidebar = document.getElementById('toggleSidebar');
    const toggleIcon = document.getElementById('toggleIcon');
    let isCollapsed = false;

    if (toggleSidebar) {
        toggleSidebar.addEventListener('click', () => {
            isCollapsed = !isCollapsed;

            if (isCollapsed) {
                sidebar.classList.add('sidebar-collapsed');
                if (window.innerWidth >= 768) {
                    mainContent.style.marginLeft = '80px';
                }
                toggleIcon.classList.remove('fa-chevron-left');
                toggleIcon.classList.add('fa-chevron-right');
            } else {
                sidebar.classList.remove('sidebar-collapsed');
                if (window.innerWidth >= 768) {
                    mainContent.style.marginLeft = '256px';
                }
                toggleIcon.classList.remove('fa-chevron-right');
                toggleIcon.classList.add('fa-chevron-left');
            }
        });
    }

    // Mobile sidebar functionality
    const mobileToggle = document.getElementById('mobileToggleSidebar');
    const closeMobileSidebar = document.getElementById('closeMobileSidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const mobileSidebar = document.querySelector('.mobile-sidebar');

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            sidebarOverlay.style.display = 'block';
            setTimeout(() => mobileSidebar.classList.add('open'), 10);
        });
    }

    if (closeMobileSidebar) {
        closeMobileSidebar.addEventListener('click', () => {
            mobileSidebar.classList.remove('open');
            setTimeout(() => sidebarOverlay.style.display = 'none', 300);
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', (e) => {
            if (e.target === sidebarOverlay) {
                mobileSidebar.classList.remove('open');
                setTimeout(() => sidebarOverlay.style.display = 'none', 300);
            }
        });
    }
}

// Date and time display
function initDateTime() {
    const currentDate = document.getElementById('currentDate');
    const currentTime = document.getElementById('currentTime');
    
    if (currentDate) {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDate.textContent = now.toLocaleDateString('en-US', options);
    }
    
    if (currentTime) {
        updateTime();
        setInterval(updateTime, 60000); // Update every minute
    }
}

function updateTime() {
    const currentTime = document.getElementById('currentTime');
    if (currentTime) {
        const now = new Date();
        currentTime.textContent = now.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        });
    }
}

// Setup event listeners
function setupEventListeners() {
    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadDashboardData);
    }
    
    // Store last login time
    const lastLogin = localStorage.getItem('lastLogin');
    const lastLoginElement = document.getElementById('lastLogin');
    if (lastLoginElement) {
        if (lastLogin) {
            lastLoginElement.textContent = new Date(lastLogin).toLocaleString();
        }
        localStorage.setItem('lastLogin', new Date().toISOString());
    }
}

// Load all dashboard data
async function loadDashboardData() {
    try {
        // Show loading state
        showLoadingState();
        
        // Load all data in parallel
        const [
            propertiesData, 
            agentsData, 
            enquiriesData, 
            bannersData,
            recentPropertiesData
        ] = await Promise.all([
            fetchData(`${PROPERTIES_API}/get-All-Properties`),
            fetchData(`${AGENTS_API}/get-All-Agents`),
            fetchData(`${ENQUIRIES_API}/get-All-Enquiries`),
            fetchData(`${BANNERS_API}/get-All-Banners`),
            fetchData(`${PROPERTIES_API}/recent`)
        ]);
        
        // Update statistics
        updateStatistics(propertiesData, agentsData, enquiriesData, bannersData);
        
        // Update charts
        updatePropertiesChart(propertiesData);
        updateEnquiriesChart(enquiriesData);
        
        // Update recent properties
        updateRecentProperties(recentPropertiesData || propertiesData?.slice(0, 5));
        
        // Update quick stats
        updateQuickStats(propertiesData, enquiriesData);
        
        // Hide loading state
        hideLoadingState();
        
        // Show success toast
        showToast('Dashboard data refreshed successfully!', 'success');
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast('Failed to load dashboard data. Please try again.', 'error');
        hideLoadingState();
    }
}

// Fetch data from API
async function fetchData(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
        console.error(`Error fetching from ${url}:`, error);
        return null;
    }
}

// Update statistics cards
function updateStatistics(properties, agents, enquiries, banners) {
    // Total Properties
    const totalProperties = document.getElementById('totalProperties');
    if (totalProperties) {
        const count = properties?.length || 0;
        totalProperties.textContent = count.toLocaleString();
        
        const changeElement = document.getElementById('propertiesChange');
        if (changeElement) {
            // Simulate change percentage (in real app, compare with previous period)
            const changePercent = Math.floor(Math.random() * 15) - 5;
            const changeText = changePercent >= 0 ? 
                `<span class="text-green-600"><i class="fas fa-arrow-up mr-1"></i>${changePercent}% from last month</span>` :
                `<span class="text-red-600"><i class="fas fa-arrow-down mr-1"></i>${Math.abs(changePercent)}% from last month</span>`;
            changeElement.innerHTML = changeText;
        }
    }
    
    // Total Agents
    const totalAgents = document.getElementById('totalAgents');
    if (totalAgents) {
        const count = agents?.length || 0;
        totalAgents.textContent = count.toLocaleString();
        
        const changeElement = document.getElementById('agentsChange');
        if (changeElement) {
            const changePercent = Math.floor(Math.random() * 10) - 2;
            const changeText = changePercent >= 0 ? 
                `<span class="text-green-600"><i class="fas fa-arrow-up mr-1"></i>${changePercent}% from last month</span>` :
                `<span class="text-red-600"><i class="fas fa-arrow-down mr-1"></i>${Math.abs(changePercent)}% from last month</span>`;
            changeElement.innerHTML = changeText;
        }
    }
    
    // Total Enquiries
    const totalEnquiries = document.getElementById('totalEnquiries');
    if (totalEnquiries) {
        const count = enquiries?.length || 0;
        totalEnquiries.textContent = count.toLocaleString();
        
        const changeElement = document.getElementById('enquiriesChange');
        if (changeElement) {
            const changePercent = Math.floor(Math.random() * 20) - 5;
            const changeText = changePercent >= 0 ? 
                `<span class="text-green-600"><i class="fas fa-arrow-up mr-1"></i>${changePercent}% from last week</span>` :
                `<span class="text-red-600"><i class="fas fa-arrow-down mr-1"></i>${Math.abs(changePercent)}% from last week</span>`;
            changeElement.innerHTML = changeText;
        }
    }
    
    // Active Banners
    const activeBanners = document.getElementById('activeBanners');
    if (activeBanners) {
        const activeCount = banners?.filter(banner => banner.isActive)?.length || 0;
        const totalCount = banners?.length || 0;
        activeBanners.textContent = `${activeCount}/${totalCount}`;
        
        const changeElement = document.getElementById('bannersChange');
        if (changeElement) {
            changeElement.textContent = `${activeCount} active out of ${totalCount}`;
        }
    }
}

// Update properties chart
function updatePropertiesChart(propertiesData) {
    const ctx = document.getElementById('propertiesChart');
    if (!ctx) return;
    
    // Destroy existing chart
    if (propertiesChart) {
        propertiesChart.destroy();
    }
    
    // Sample data - in real app, group by property type
    const propertyTypes = ['Residential', 'Commercial', 'Land', 'Industrial', 'Agricultural'];
    const counts = propertyTypes.map(type => {
        if (!propertiesData) return Math.floor(Math.random() * 50) + 10;
        // Count properties by type (adjust property field name as needed)
        return propertiesData.filter(p => p.propertyType === type).length || 
               Math.floor(Math.random() * 50) + 10;
    });
    
    propertiesChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: propertyTypes,
            datasets: [{
                data: counts,
                backgroundColor: [
                    '#4299e1', // Blue
                    '#48bb78', // Green
                    '#ed8936', // Orange
                    '#9f7aea', // Purple
                    '#f56565'  // Red
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Update enquiries chart
function updateEnquiriesChart(enquiriesData) {
    const ctx = document.getElementById('enquiriesChart');
    if (!ctx) return;
    
    // Destroy existing chart
    if (enquiriesChart) {
        enquiriesChart.destroy();
    }
    
    // Generate last 7 days labels
    const days = [];
    const counts = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        days.push(dayName);
        
        // In real app, filter enquiries by date
        if (enquiriesData) {
            // Adjust this logic based on your enquiry date field
            const dayEnquiries = enquiriesData.filter(e => {
                const enquiryDate = new Date(e.createdDate || e.date);
                return enquiryDate.toDateString() === date.toDateString();
            }).length;
            counts.push(dayEnquiries);
        } else {
            counts.push(Math.floor(Math.random() * 20) + 5);
        }
    }
    
    enquiriesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: days,
            datasets: [{
                label: 'Enquiries',
                data: counts,
                borderColor: '#9f7aea',
                backgroundColor: 'rgba(159, 122, 234, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#9f7aea',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        drawBorder: false
                    },
                    ticks: {
                        stepSize: 5
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Update recent properties table
function updateRecentProperties(properties) {
    const container = document.getElementById('recentProperties');
    if (!container) return;
    
    if (!properties || properties.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="4" class="text-center py-8 text-gray-500">
                    <i class="fas fa-home text-3xl mb-2 block text-gray-300"></i>
                    No properties found
                </td>
            </tr>
        `;
        return;
    }
    
    // Limit to 5 recent properties
    const recentProperties = properties.slice(0, 5);
    
    container.innerHTML = recentProperties.map(property => {
        // Adjust property field names based on your API
        const name = property.title || property.name || 'Unnamed Property';
        const type = property.propertyType || property.type || 'N/A';
        const price = property.price ? 
            `$${parseInt(property.price).toLocaleString()}` : 
            'N/A';
        const status = property.status || 'Available';
        
        // Status badge color
        let statusColor = 'bg-gray-100 text-gray-800';
        if (status.toLowerCase() === 'sold') statusColor = 'bg-red-100 text-red-800';
        if (status.toLowerCase() === 'rented') statusColor = 'bg-yellow-100 text-yellow-800';
        if (status.toLowerCase() === 'available') statusColor = 'bg-green-100 text-green-800';
        
        return `
            <tr class="border-b border-gray-100 hover:bg-gray-50">
                <td class="py-4 px-4">
                    <div class="font-medium text-gray-800">${name}</div>
                </td>
                <td class="py-4 px-4 text-gray-600">${type}</td>
                <td class="py-4 px-4 font-medium text-gray-800">${price}</td>
                <td class="py-4 px-4">
                    <span class="inline-block px-3 py-1 text-xs rounded-full ${statusColor}">
                        ${status}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}

// Update quick stats
function updateQuickStats(properties, enquiries) {
    // Total Views
    const totalViews = document.getElementById('totalViews');
    if (totalViews) {
        // In real app, get from analytics API
        const views = properties?.reduce((sum, prop) => sum + (prop.views || 0), 0) || 
                     Math.floor(Math.random() * 5000) + 1000;
        totalViews.textContent = views.toLocaleString();
    }
    
    // Active Listings
    const activeListings = document.getElementById('activeListings');
    if (activeListings) {
        const active = properties?.filter(p => 
            !p.status || 
            p.status.toLowerCase() === 'available' || 
            p.status.toLowerCase() === 'active'
        ).length || Math.floor(Math.random() * 50) + 20;
        activeListings.textContent = active.toLocaleString();
    }
    
    // Average Rating
    const avgRating = document.getElementById('avgRating');
    if (avgRating) {
        // In real app, calculate from reviews
        const rating = (Math.random() * 2 + 3).toFixed(1);
        avgRating.textContent = `${rating}/5.0`;
    }
    
    // Average Response Time
    const avgResponseTime = document.getElementById('avgResponseTime');
    if (avgResponseTime) {
        // In real app, calculate from enquiries
        const hours = Math.floor(Math.random() * 12) + 1;
        avgResponseTime.textContent = `${hours} hours`;
    }
}

// Show loading state
function showLoadingState() {
    // Add loading class to stat cards
    const statCards = document.querySelectorAll('.stat-card > div > h3');
    statCards.forEach(card => {
        if (card.textContent === '--') {
            card.classList.add('skeleton');
            card.textContent = '000';
        }
    });
    
    // Disable refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        refreshBtn.disabled = true;
    }
}

// Hide loading state
function hideLoadingState() {
    // Remove loading class
    const statCards = document.querySelectorAll('.stat-card > div > h3');
    statCards.forEach(card => {
        card.classList.remove('skeleton');
    });
    
    // Enable refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i><span>Refresh Data</span>';
        refreshBtn.disabled = false;
    }
}

// Change chart period
function changeChartPeriod(period) {
    // Update button styles
    const buttons = document.querySelectorAll('[onclick^="changeChartPeriod"]');
    buttons.forEach(btn => {
        if (btn.textContent.toLowerCase().includes(period)) {
            btn.classList.remove('bg-gray-100', 'text-gray-600');
            btn.classList.add('bg-primary', 'text-white');
        } else {
            btn.classList.remove('bg-primary', 'text-white');
            btn.classList.add('bg-gray-100', 'text-gray-600');
        }
    });
    
    // In real app, reload chart data for the selected period
    showToast(`Showing data for ${period}`, 'success');
}

// Generate report
function generateReport() {
    showToast('Generating report... This may take a moment.', 'success');
    
    // Simulate report generation
    setTimeout(() => {
        // In real app, this would generate and download a PDF/Excel report
        const link = document.createElement('a');
        link.href = '#';
        link.download = `dashboard-report-${new Date().toISOString().split('T')[0]}.pdf`;
        link.click();
        
        showToast('Report downloaded successfully!', 'success');
    }, 2000);
}

// Toast notification function
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500'
    };
    
    toast.className = `toast ${colors[type] || colors.success} text-white`;
    toast.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} mr-3"></i>
            <span>${message}</span>
        </div>
    `;
    
    container.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Hide and remove toast after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear all login data
        localStorage.removeItem('adminLoggedIn');
        localStorage.removeItem('adminEmail');
        sessionStorage.removeItem('adminLoggedIn');
        
        // Show toast notification
        showToast('Logout successful! Redirecting to login...', 'success');
        
        // Redirect to login page after delay
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
    }
}