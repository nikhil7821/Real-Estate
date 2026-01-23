// Login check at the beginning
(function checkLogin() {
    const isLoggedIn = localStorage.getItem('adminLoggedIn') === 'true' || 
                       sessionStorage.getItem('adminLoggedIn') === 'true';
    
    if (!isLoggedIn) {
        window.location.href = 'admin-login.html';
    }
})();

// Base URLs for APIs
const API_BASE = 'http://localhost:8082/api';
const AGENTS_API = `${API_BASE}/agents`;
const PROPERTIES_API = `${API_BASE}/properties`;

// Global variables
let currentAgents = [];
let currentPage = 1;
let itemsPerPage = 12;
let totalPages = 1;
let isListView = false; // Default to grid view for agents
let selectedAgentId = null;
let profileImageFile = null;

// Initialize agent management
document.addEventListener('DOMContentLoaded', function() {
    // Initialize sidebar
    initSidebar();
    
    // Load agents
    loadAgents();
    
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

// Setup event listeners
function setupEventListeners() {
    // Add agent button
    const addAgentBtn = document.getElementById('addAgentBtn');
    if (addAgentBtn) {
        addAgentBtn.addEventListener('click', openAddModal);
    }

    // View toggle buttons
    const listViewBtn = document.getElementById('listViewBtn');
    const gridViewBtn = document.getElementById('gridViewBtn');
    
    if (listViewBtn && gridViewBtn) {
        listViewBtn.addEventListener('click', () => toggleView(true));
        gridViewBtn.addEventListener('click', () => toggleView(false));
        
        // Set initial view state
        toggleView(isListView);
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }

    // Filter dropdowns
    const statusFilter = document.getElementById('statusFilter');
    const experienceFilter = document.getElementById('experienceFilter');
    const specializationFilter = document.getElementById('specializationFilter');
    
    if (statusFilter) statusFilter.addEventListener('change', handleFilterChange);
    if (experienceFilter) experienceFilter.addEventListener('change', handleFilterChange);
    if (specializationFilter) specializationFilter.addEventListener('change', handleFilterChange);

    // Clear filters button
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }

    // Profile image upload
    const profileImageUpload = document.getElementById('profileImageUpload');
    const profileImageInput = document.getElementById('profileImage');
    
    if (profileImageUpload && profileImageInput) {
        profileImageUpload.addEventListener('click', () => profileImageInput.click());
        profileImageInput.addEventListener('change', handleProfileImageUpload);
        
        // Drag and drop functionality
        profileImageUpload.addEventListener('dragover', (e) => {
            e.preventDefault();
            profileImageUpload.style.borderColor = '#4299e1';
            profileImageUpload.style.backgroundColor = '#ebf8ff';
        });
        
        profileImageUpload.addEventListener('dragleave', () => {
            profileImageUpload.style.borderColor = '#cbd5e0';
            profileImageUpload.style.backgroundColor = '';
        });
        
        profileImageUpload.addEventListener('drop', (e) => {
            e.preventDefault();
            profileImageUpload.style.borderColor = '#cbd5e0';
            profileImageUpload.style.backgroundColor = '';
            
            if (e.dataTransfer.files.length > 0) {
                profileImageInput.files = e.dataTransfer.files;
                handleProfileImageUpload({ target: profileImageInput });
            }
        });
    }

    // Modal controls
    const modal = document.getElementById('agentModal');
    const viewModal = document.getElementById('viewAgentModal');
    const deleteModal = document.getElementById('deleteModal');
    
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const closeViewModalBtn = document.getElementById('closeViewModalBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (closeViewModalBtn) closeViewModalBtn.addEventListener('click', closeViewModal);
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', confirmDeleteAgent);

    // Close modals when clicking outside
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }
    
    if (viewModal) {
        viewModal.addEventListener('click', (e) => {
            if (e.target === viewModal) closeViewModal();
        });
    }
    
    if (deleteModal) {
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) closeDeleteModal();
        });
    }

    // Form submission
    const agentForm = document.getElementById('agentForm');
    if (agentForm) {
        agentForm.addEventListener('submit', handleFormSubmit);
    }

    // Pagination
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (prevPageBtn) prevPageBtn.addEventListener('click', () => changePage(currentPage - 1));
    if (nextPageBtn) nextPageBtn.addEventListener('click', () => changePage(currentPage + 1));
}

// Debounce function for search
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Load agents
async function loadAgents() {
    try {
        showLoading();
        
        const response = await fetch(`${AGENTS_API}/get-All-Agents`);
        if (!response.ok) throw new Error('Failed to load agents');
        
        const agents = await response.json();
        currentAgents = agents || [];
        
        // Load properties to calculate assigned properties count
        await loadPropertiesStats();
        
        applyFilters();
        updateStatistics();
        updateAgentsCount();
        displayAgents();
        setupPagination();
        
        hideLoading();
        
        if (agents.length === 0) {
            showEmptyState();
        }
    } catch (error) {
        console.error('Error loading agents:', error);
        showToast('Failed to load agents. Please try again.', 'error');
        hideLoading();
        showEmptyState();
    }
}

// Load properties for statistics
async function loadPropertiesStats() {
    try {
        const response = await fetch(`${PROPERTIES_API}/get-All-Properties`);
        if (!response.ok) return;
        
        const properties = await response.json();
        
        // Calculate properties per agent
        currentAgents.forEach(agent => {
            agent.assignedProperties = properties?.filter(p => p.agentId === agent.id)?.length || 0;
        });
    } catch (error) {
        console.error('Error loading properties for stats:', error);
    }
}

// Show loading state
function showLoading() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const listView = document.getElementById('listView');
    const gridView = document.getElementById('gridView');
    
    if (loadingState) loadingState.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');
    if (listView) listView.classList.add('hidden');
    if (gridView) gridView.classList.add('hidden');
}

// Hide loading state
function hideLoading() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) loadingState.classList.add('hidden');
}

// Show empty state
function showEmptyState() {
    const emptyState = document.getElementById('emptyState');
    const listView = document.getElementById('listView');
    const gridView = document.getElementById('gridView');
    
    if (emptyState) emptyState.classList.remove('hidden');
    if (listView) listView.classList.add('hidden');
    if (gridView) gridView.classList.add('hidden');
}

// Update statistics
function updateStatistics() {
    const totalAgents = currentAgents.length;
    const activeAgents = currentAgents.filter(a => a.status === 'ACTIVE').length;
    const totalProperties = currentAgents.reduce((sum, agent) => sum + (agent.assignedProperties || 0), 0);
    
    // Calculate average rating (mock data for now)
    const avgRating = (totalAgents > 0 ? 
        currentAgents.reduce((sum, agent) => sum + (agent.rating || 4.5), 0) / totalAgents : 
        4.5).toFixed(1);
    
    // Update statistics cards
    const totalAgentsCount = document.getElementById('totalAgentsCount');
    const activeAgentsCount = document.getElementById('activeAgentsCount');
    const totalPropertiesCount = document.getElementById('totalPropertiesCount');
    const avgRatingElement = document.getElementById('avgRating');
    const agentsChange = document.getElementById('agentsChange');
    
    if (totalAgentsCount) totalAgentsCount.textContent = totalAgents;
    if (activeAgentsCount) activeAgentsCount.textContent = activeAgents;
    if (totalPropertiesCount) totalPropertiesCount.textContent = totalProperties;
    if (avgRatingElement) avgRatingElement.textContent = avgRating;
    
    if (agentsChange) {
        // Mock change percentage
        const changePercent = Math.floor(Math.random() * 15) - 5;
        const changeText = changePercent >= 0 ? 
            `<i class="fas fa-arrow-up mr-1"></i>${changePercent}% from last month` :
            `<i class="fas fa-arrow-down mr-1"></i>${Math.abs(changePercent)}% from last month`;
        agentsChange.innerHTML = changeText;
    }
}

// Apply filters
function applyFilters() {
    let filteredAgents = [...currentAgents];
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter').value;
    if (statusFilter) {
        filteredAgents = filteredAgents.filter(agent => 
            agent.status === statusFilter
        );
    }
    
    // Experience filter
    const experienceFilter = document.getElementById('experienceFilter').value;
    if (experienceFilter) {
        const [min, max] = experienceFilter.split('-');
        filteredAgents = filteredAgents.filter(agent => {
            const experience = parseFloat(agent.experience) || 0;
            if (max === '+') {
                return experience >= parseFloat(min);
            }
            return experience >= parseFloat(min) && experience <= parseFloat(max);
        });
    }
    
    // Specialization filter
    const specializationFilter = document.getElementById('specializationFilter').value;
    if (specializationFilter) {
        filteredAgents = filteredAgents.filter(agent => 
            agent.specialization === specializationFilter
        );
    }
    
    // Search filter
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    if (searchTerm) {
        filteredAgents = filteredAgents.filter(agent =>
            (agent.name && agent.name.toLowerCase().includes(searchTerm)) ||
            (agent.email && agent.email.toLowerCase().includes(searchTerm)) ||
            (agent.phone && agent.phone.toLowerCase().includes(searchTerm)) ||
            (agent.title && agent.title.toLowerCase().includes(searchTerm))
        );
    }
    
    return filteredAgents;
}

// Handle filter change
function handleFilterChange() {
    currentPage = 1;
    displayAgents();
    setupPagination();
    updateAgentsCount();
}

// Handle search
function handleSearch() {
    currentPage = 1;
    displayAgents();
    setupPagination();
    updateAgentsCount();
}

// Clear filters
function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('experienceFilter').value = '';
    document.getElementById('specializationFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    currentPage = 1;
    displayAgents();
    setupPagination();
    updateAgentsCount();
}

// Toggle view between list and grid
function toggleView(isList) {
    isListView = isList;
    const listViewBtn = document.getElementById('listViewBtn');
    const gridViewBtn = document.getElementById('gridViewBtn');
    const listView = document.getElementById('listView');
    const gridView = document.getElementById('gridView');
    
    if (isListView) {
        listViewBtn.classList.remove('bg-gray-200', 'text-gray-700');
        listViewBtn.classList.add('bg-primary', 'text-white');
        gridViewBtn.classList.remove('bg-primary', 'text-white');
        gridViewBtn.classList.add('bg-gray-200', 'text-gray-700');
        
        listView.classList.remove('hidden');
        gridView.classList.add('hidden');
    } else {
        gridViewBtn.classList.remove('bg-gray-200', 'text-gray-700');
        gridViewBtn.classList.add('bg-primary', 'text-white');
        listViewBtn.classList.remove('bg-primary', 'text-white');
        listViewBtn.classList.add('bg-gray-200', 'text-gray-700');
        
        gridView.classList.remove('hidden');
        listView.classList.add('hidden');
    }
    
    displayAgents();
}

// Update agents count
function updateAgentsCount() {
    const filteredAgents = applyFilters();
    const countElement = document.getElementById('agentsCount');
    
    if (countElement) {
        const start = (currentPage - 1) * itemsPerPage + 1;
        const end = Math.min(currentPage * itemsPerPage, filteredAgents.length);
        
        if (filteredAgents.length === 0) {
            countElement.textContent = 'No agents found';
        } else {
            countElement.textContent = `Showing ${start}-${end} of ${filteredAgents.length} agents`;
        }
    }
}

// Display agents
function displayAgents() {
    const filteredAgents = applyFilters();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedAgents = filteredAgents.slice(startIndex, endIndex);
    
    if (isListView) {
        displayListAgents(paginatedAgents);
    } else {
        displayGridAgents(paginatedAgents);
    }
}

// Display agents in list view
function displayListAgents(agents) {
    const tableBody = document.getElementById('agentsTableBody');
    if (!tableBody) return;
    
    if (agents.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    <i class="fas fa-user-tie text-3xl mb-3 block text-gray-300"></i>
                    No agents found
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = agents.map(agent => {
        // Profile image URL
        const profileImageUrl = agent.profileImage ? 
            `${AGENTS_API}/get-Profile-Image/${agent.id}` : 
            `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Agent')}&background=1a365d&color=fff&size=80`;
        
        // Status badge
        const statusText = agent.status || 'ACTIVE';
        let statusClass = 'status-active';
        if (statusText === 'INACTIVE') statusClass = 'status-inactive';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Experience
        const experience = agent.experience ? `${agent.experience} years` : 'N/A';
        
        // Assigned properties
        const propertiesCount = agent.assignedProperties || 0;
        
        return `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="flex-shrink-0 h-12 w-12">
                            <img class="h-12 w-12 rounded-full object-cover" src="${profileImageUrl}" alt="${agent.name}">
                        </div>
                        <div class="ml-4">
                            <div class="text-sm font-medium text-gray-900">${agent.name || 'Unnamed Agent'}</div>
                            <div class="text-sm text-gray-500">${agent.title || 'Agent'}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-sm text-gray-900">${agent.email || 'N/A'}</div>
                    <div class="text-sm text-gray-500">${agent.phone || 'N/A'}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ${experience}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <span class="property-count">${propertiesCount}</span>
                        <span class="ml-2 text-sm text-gray-500">properties</span>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div class="flex space-x-2">
                        <button onclick="viewAgent('${agent.id}')" class="text-blue-600 hover:text-blue-900" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button onclick="editAgent('${agent.id}')" class="text-green-600 hover:text-green-900" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteAgentPrompt('${agent.id}')" class="text-red-600 hover:text-red-900" title="Delete">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Display agents in grid view
function displayGridAgents(agents) {
    const gridView = document.getElementById('gridView');
    if (!gridView) return;
    
    if (agents.length === 0) {
        gridView.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-user-tie text-3xl mb-3 block text-gray-300"></i>
                <p class="text-gray-500">No agents found</p>
            </div>
        `;
        return;
    }
    
    gridView.innerHTML = agents.map(agent => {
        // Profile image URL
        const profileImageUrl = agent.profileImage ? 
            `${AGENTS_API}/get-Profile-Image/${agent.id}` : 
            `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Agent')}&background=1a365d&color=fff&size=150`;
        
        // Status badge
        const statusText = agent.status || 'ACTIVE';
        let statusClass = 'status-active';
        if (statusText === 'INACTIVE') statusClass = 'status-inactive';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Experience
        const experience = agent.experience ? `${agent.experience} years exp` : 'N/A';
        
        // Assigned properties
        const propertiesCount = agent.assignedProperties || 0;
        
        // Specialization
        const specialization = agent.specialization || 'General';
        
        return `
            <div class="bg-white rounded-lg shadow-sm overflow-hidden agent-card">
                <div class="relative">
                    <img src="${profileImageUrl}" alt="${agent.name}" class="w-full h-48 object-cover">
                    <div class="absolute top-3 right-3">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </div>
                </div>
                <div class="p-4">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <h4 class="font-semibold text-lg text-gray-800">${agent.name || 'Unnamed Agent'}</h4>
                            <p class="text-gray-600 text-sm">${agent.title || 'Real Estate Agent'}</p>
                        </div>
                        <span class="property-count">${propertiesCount}</span>
                    </div>
                    
                    <div class="space-y-3 mb-4">
                        <div class="flex items-center text-sm text-gray-600">
                            <i class="fas fa-briefcase mr-2 text-gray-400"></i>
                            <span>${specialization}</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-600">
                            <i class="fas fa-clock mr-2 text-gray-400"></i>
                            <span>${experience}</span>
                        </div>
                        <div class="flex items-center text-sm text-gray-600">
                            <i class="fas fa-envelope mr-2 text-gray-400"></i>
                            <span class="truncate">${agent.email || 'N/A'}</span>
                        </div>
                    </div>
                    
                    <div class="flex justify-between space-x-2">
                        <button onclick="viewAgent('${agent.id}')" class="flex-1 bg-blue-50 text-blue-600 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium">
                            <i class="fas fa-eye mr-1"></i> View
                        </button>
                        <button onclick="editAgent('${agent.id}')" class="flex-1 bg-green-50 text-green-600 hover:bg-green-100 py-2 rounded-lg text-sm font-medium">
                            <i class="fas fa-edit mr-1"></i> Edit
                        </button>
                        <button onclick="deleteAgentPrompt('${agent.id}')" class="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-medium">
                            <i class="fas fa-trash-alt mr-1"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Setup pagination
function setupPagination() {
    const filteredAgents = applyFilters();
    totalPages = Math.ceil(filteredAgents.length / itemsPerPage);
    
    const paginationContainer = document.getElementById('paginationContainer');
    const pageNumbers = document.getElementById('pageNumbers');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (filteredAgents.length <= itemsPerPage) {
        if (paginationContainer) paginationContainer.classList.add('hidden');
        return;
    }
    
    if (paginationContainer) paginationContainer.classList.remove('hidden');
    
    // Update page numbers
    if (pageNumbers) {
        pageNumbers.innerHTML = '';
        
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `px-4 py-2 border-t border-b border-gray-300 ${i === currentPage ? 'bg-primary text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => changePage(i));
            pageNumbers.appendChild(pageBtn);
        }
    }
    
    // Update prev/next buttons
    if (prevPageBtn) {
        prevPageBtn.disabled = currentPage === 1;
        prevPageBtn.classList.toggle('opacity-50 cursor-not-allowed', currentPage === 1);
    }
    
    if (nextPageBtn) {
        nextPageBtn.disabled = currentPage === totalPages;
        nextPageBtn.classList.toggle('opacity-50 cursor-not-allowed', currentPage === totalPages);
    }
}

// Change page
function changePage(page) {
    if (page < 1 || page > totalPages) return;
    
    currentPage = page;
    displayAgents();
    setupPagination();
    updateAgentsCount();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Open add agent modal
function openAddModal() {
    const modal = document.getElementById('agentModal');
    const modalTitle = document.getElementById('modalTitle');
    
    if (modalTitle) modalTitle.textContent = 'Add New Agent';
    
    // Reset form
    const form = document.getElementById('agentForm');
    if (form) form.reset();
    
    // Reset profile image
    profileImageFile = null;
    updateProfileImagePreview();
    
    // Reset skill levels
    updateSkillLevel('negotiation', 3);
    updateSkillLevel('knowledge', 4);
    updateSkillLevel('client', 5);
    
    // Show modal
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Handle profile image upload
function handleProfileImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        showToast('Please upload only image files', 'error');
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        showToast('File size should not exceed 2MB', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        profileImageFile = {
            name: file.name,
            file: file,
            data: e.target.result
        };
        updateProfileImagePreview();
    };
    reader.readAsDataURL(file);
}

// Update profile image preview
function updateProfileImagePreview() {
    const previewContainer = document.getElementById('profileImagePreview');
    if (!previewContainer) return;
    
    if (profileImageFile) {
        previewContainer.innerHTML = `<img src="${profileImageFile.data}" alt="Profile Preview" class="profile-image-preview">`;
    } else {
        previewContainer.innerHTML = `
            <i class="fas fa-camera text-gray-400 text-3xl mb-2"></i>
            <span class="text-gray-500 text-sm">Upload Photo</span>
        `;
    }
}

// Update skill level display
function updateSkillLevel(skill, value) {
    const valueElement = document.getElementById(`${skill}Value`);
    const levelElement = document.getElementById(`${skill}Level`);
    
    if (valueElement) valueElement.textContent = `${value}/5`;
    if (levelElement) {
        levelElement.className = `skill-level-fill skill-level-${value}`;
    }
}

// Open edit agent modal
async function editAgent(agentId) {
    try {
        const response = await fetch(`${AGENTS_API}/get-Agent-By-Id/${agentId}`);
        if (!response.ok) throw new Error('Failed to fetch agent');
        
        const agent = await response.json();
        
        // Set modal title
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.textContent = 'Edit Agent';
        
        // Fill form with agent data
        document.getElementById('agentId').value = agent.id;
        document.getElementById('fullName').value = agent.name || '';
        document.getElementById('title').value = agent.title || '';
        document.getElementById('email').value = agent.email || '';
        document.getElementById('phone').value = agent.phone || '';
        document.getElementById('licenseNumber').value = agent.licenseNumber || '';
        document.getElementById('experience').value = agent.experience || '';
        document.getElementById('specialization').value = agent.specialization || '';
        document.getElementById('status').value = agent.status || 'ACTIVE';
        document.getElementById('bio').value = agent.bio || '';
        document.getElementById('facebook').value = agent.facebook || '';
        document.getElementById('twitter').value = agent.twitter || '';
        document.getElementById('linkedin').value = agent.linkedin || '';
        document.getElementById('instagram').value = agent.instagram || '';
        document.getElementById('officeLocation').value = agent.officeLocation || '';
        document.getElementById('languages').value = agent.languages || '';
        document.getElementById('achievements').value = agent.achievements || '';
        
        // Set skill levels
        const negotiationSkill = agent.negotiationSkill || 3;
        const knowledgeSkill = agent.knowledgeSkill || 4;
        const clientSkill = agent.clientSkill || 5;
        
        document.getElementById('negotiationSkill').value = negotiationSkill;
        document.getElementById('knowledgeSkill').value = knowledgeSkill;
        document.getElementById('clientSkill').value = clientSkill;
        
        updateSkillLevel('negotiation', negotiationSkill);
        updateSkillLevel('knowledge', knowledgeSkill);
        updateSkillLevel('client', clientSkill);
        
        // Load existing profile image
        profileImageFile = null;
        if (agent.profileImage) {
            profileImageFile = {
                name: 'profile-image.jpg',
                data: `${AGENTS_API}/get-Profile-Image/${agent.id}`,
                isExisting: true
            };
        }
        updateProfileImagePreview();
        
        // Show modal
        const modal = document.getElementById('agentModal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        console.error('Error loading agent for edit:', error);
        showToast('Failed to load agent for editing', 'error');
    }
}

// View agent details
async function viewAgent(agentId) {
    try {
        const response = await fetch(`${AGENTS_API}/get-Agent-By-Id/${agentId}`);
        if (!response.ok) throw new Error('Failed to fetch agent');
        
        const agent = await response.json();
        
        // Load assigned properties
        let assignedProperties = [];
        try {
            const propertiesResponse = await fetch(`${PROPERTIES_API}/get-All-Properties`);
            if (propertiesResponse.ok) {
                const allProperties = await propertiesResponse.json();
                assignedProperties = allProperties.filter(p => p.agentId === agentId);
            }
        } catch (propertiesError) {
            console.error('Error loading assigned properties:', propertiesError);
        }
        
        // Profile image URL
        const profileImageUrl = agent.profileImage ? 
            `${AGENTS_API}/get-Profile-Image/${agent.id}` : 
            `https://ui-avatars.com/api/?name=${encodeURIComponent(agent.name || 'Agent')}&background=1a365d&color=fff&size=200`;
        
        // Status badge
        const statusText = agent.status || 'ACTIVE';
        let statusClass = 'status-active';
        if (statusText === 'INACTIVE') statusClass = 'status-inactive';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Build agent details HTML
        const detailsContent = `
            <div class="space-y-6">
                <!-- Header -->
                <div class="flex flex-col md:flex-row items-center md:items-start space-y-4 md:space-y-0 md:space-x-6">
                    <img src="${profileImageUrl}" alt="${agent.name}" class="w-32 h-32 rounded-full object-cover">
                    <div class="text-center md:text-left">
                        <h3 class="text-2xl font-bold text-gray-800">${agent.name || 'Unnamed Agent'}</h3>
                        <p class="text-gray-600">${agent.title || 'Real Estate Agent'}</p>
                        <div class="mt-2">
                            <span class="status-badge ${statusClass}">${statusText}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Basic Info -->
                <div class="bg-gray-50 rounded-lg p-4">
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Contact Information</h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm text-gray-600">Email</p>
                            <p class="font-medium">${agent.email || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Phone</p>
                            <p class="font-medium">${agent.phone || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">License Number</p>
                            <p class="font-medium">${agent.licenseNumber || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Office Location</p>
                            <p class="font-medium">${agent.officeLocation || 'N/A'}</p>
                        </div>
                    </div>
                </div>
                
                <!-- Professional Details -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-gray-50 rounded-lg p-4">
                        <h4 class="font-semibold text-lg text-gray-800 mb-3">Professional Details</h4>
                        <div class="space-y-3">
                            <div>
                                <p class="text-sm text-gray-600">Experience</p>
                                <p class="font-medium">${agent.experience || '0'} years</p>
                            </div>
                            <div>
                                <p class="text-sm text-gray-600">Specialization</p>
                                <p class="font-medium">${agent.specialization || 'General'}</p>
                            </div>
                            <div>
                                <p class="text-sm text-gray-600">Languages</p>
                                <p class="font-medium">${agent.languages || 'English'}</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="bg-gray-50 rounded-lg p-4">
                        <h4 class="font-semibold text-lg text-gray-800 mb-3">Skills</h4>
                        <div class="space-y-3">
                            <div>
                                <div class="flex justify-between text-sm text-gray-600 mb-1">
                                    <span>Negotiation Skills</span>
                                    <span>${agent.negotiationSkill || 3}/5</span>
                                </div>
                                <div class="skill-level">
                                    <div class="skill-level-fill skill-level-${agent.negotiationSkill || 3}"></div>
                                </div>
                            </div>
                            <div>
                                <div class="flex justify-between text-sm text-gray-600 mb-1">
                                    <span>Market Knowledge</span>
                                    <span>${agent.knowledgeSkill || 4}/5</span>
                                </div>
                                <div class="skill-level">
                                    <div class="skill-level-fill skill-level-${agent.knowledgeSkill || 4}"></div>
                                </div>
                            </div>
                            <div>
                                <div class="flex justify-between text-sm text-gray-600 mb-1">
                                    <span>Client Relations</span>
                                    <span>${agent.clientSkill || 5}/5</span>
                                </div>
                                <div class="skill-level">
                                    <div class="skill-level-fill skill-level-${agent.clientSkill || 5}"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Bio -->
                <div>
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Bio</h4>
                    <p class="text-gray-700">${agent.bio || 'No bio available'}</p>
                </div>
                
                <!-- Assigned Properties -->
                ${assignedProperties.length > 0 ? `
                    <div>
                        <h4 class="font-semibold text-lg text-gray-800 mb-3">Assigned Properties (${assignedProperties.length})</h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            ${assignedProperties.slice(0, 4).map(property => `
                                <div class="bg-gray-50 rounded-lg p-3">
                                    <p class="font-medium text-gray-800">${property.title || 'Untitled Property'}</p>
                                    <p class="text-sm text-gray-600">${property.propertyType || 'N/A'} • $${parseFloat(property.price || 0).toLocaleString()}</p>
                                </div>
                            `).join('')}
                        </div>
                        ${assignedProperties.length > 4 ? `
                            <p class="text-gray-500 text-sm mt-2">+ ${assignedProperties.length - 4} more properties</p>
                        ` : ''}
                    </div>
                ` : ''}
                
                <!-- Social Media -->
                ${(agent.facebook || agent.twitter || agent.linkedin || agent.instagram) ? `
                    <div>
                        <h4 class="font-semibold text-lg text-gray-800 mb-3">Social Media</h4>
                        <div class="flex space-x-4">
                            ${agent.facebook ? `
                                <a href="${agent.facebook}" target="_blank" class="social-facebook hover:opacity-80">
                                    <i class="fab fa-facebook text-xl"></i>
                                </a>
                            ` : ''}
                            ${agent.twitter ? `
                                <a href="${agent.twitter}" target="_blank" class="social-twitter hover:opacity-80">
                                    <i class="fab fa-twitter text-xl"></i>
                                </a>
                            ` : ''}
                            ${agent.linkedin ? `
                                <a href="${agent.linkedin}" target="_blank" class="social-linkedin hover:opacity-80">
                                    <i class="fab fa-linkedin text-xl"></i>
                                </a>
                            ` : ''}
                            ${agent.instagram ? `
                                <a href="${agent.instagram}" target="_blank" class="social-instagram hover:opacity-80">
                                    <i class="fab fa-instagram text-xl"></i>
                                </a>
                            ` : ''}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
        
        // Update modal content
        const content = document.getElementById('agentDetailsContent');
        if (content) content.innerHTML = detailsContent;
        
        // Show modal
        const modal = document.getElementById('viewAgentModal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        console.error('Error viewing agent:', error);
        showToast('Failed to load agent details', 'error');
    }
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Validate required fields
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    
    if (!fullName) {
        showToast('Full name is required', 'error');
        return;
    }
    
    if (!email) {
        showToast('Email address is required', 'error');
        return;
    }
    
    if (!phone) {
        showToast('Phone number is required', 'error');
        return;
    }
    
    // Prepare form data
    const formData = new FormData();
    const agentId = document.getElementById('agentId').value;
    
    // Add text fields
    formData.append('name', fullName);
    formData.append('title', document.getElementById('title').value);
    formData.append('email', email);
    formData.append('phone', phone);
    formData.append('licenseNumber', document.getElementById('licenseNumber').value);
    formData.append('experience', document.getElementById('experience').value);
    formData.append('specialization', document.getElementById('specialization').value);
    formData.append('status', document.getElementById('status').value);
    formData.append('bio', document.getElementById('bio').value);
    formData.append('facebook', document.getElementById('facebook').value);
    formData.append('twitter', document.getElementById('twitter').value);
    formData.append('linkedin', document.getElementById('linkedin').value);
    formData.append('instagram', document.getElementById('instagram').value);
    formData.append('officeLocation', document.getElementById('officeLocation').value);
    formData.append('languages', document.getElementById('languages').value);
    formData.append('achievements', document.getElementById('achievements').value);
    
    // Add skill levels
    formData.append('negotiationSkill', document.getElementById('negotiationSkill').value);
    formData.append('knowledgeSkill', document.getElementById('knowledgeSkill').value);
    formData.append('clientSkill', document.getElementById('clientSkill').value);
    
    // Add profile image if uploaded
    if (profileImageFile && !profileImageFile.isExisting) {
        formData.append('profileImage', profileImageFile.file, profileImageFile.name);
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    try {
        let url = AGENTS_API;
        let method = 'POST';
        
        // If editing existing agent
        if (agentId) {
            url = `${AGENTS_API}/update-Agent/${agentId}`;
            method = 'PUT';
        }
        
        const response = await fetch(url, {
            method: method,
            body: formData
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to save agent: ${errorText}`);
        }
        
        const result = await response.json();
        
        closeModal();
        await loadAgents();
        
        showToast(`Agent ${agentId ? 'updated' : 'created'} successfully!`, 'success');
        
    } catch (error) {
        console.error('Error saving agent:', error);
        showToast(`Failed to save agent: ${error.message}`, 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Delete agent prompt
function deleteAgentPrompt(agentId) {
    selectedAgentId = agentId;
    
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Confirm delete agent
async function confirmDeleteAgent() {
    if (!selectedAgentId) return;
    
    // Check if agent has assigned properties
    try {
        const propertiesResponse = await fetch(`${PROPERTIES_API}/get-All-Properties`);
        if (propertiesResponse.ok) {
            const allProperties = await propertiesResponse.json();
            const assignedProperties = allProperties.filter(p => p.agentId === selectedAgentId);
            
            if (assignedProperties.length > 0) {
                showToast('Cannot delete agent with assigned properties. Please reassign properties first.', 'error');
                closeDeleteModal();
                return;
            }
        }
    } catch (error) {
        console.error('Error checking assigned properties:', error);
    }
    
    try {
        const response = await fetch(`${AGENTS_API}/delete-Agent/${selectedAgentId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete agent');
        
        closeDeleteModal();
        await loadAgents();
        
        showToast('Agent deleted successfully!', 'success');
        selectedAgentId = null;
        
    } catch (error) {
        console.error('Error deleting agent:', error);
        showToast('Failed to delete agent', 'error');
    }
}

// Close modal
function closeModal() {
    const modal = document.getElementById('agentModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close view modal
function closeViewModal() {
    const modal = document.getElementById('viewAgentModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close delete modal
function closeDeleteModal() {
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
    selectedAgentId = null;
}

// Toast notification function
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    
    toast.className = `toast ${type} text-white`;
    toast.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} icon mr-3"></i>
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
        localStorage.removeItem('adminLoggedIn');
        localStorage.removeItem('adminEmail');
        sessionStorage.removeItem('adminLoggedIn');
        
        showToast('Logout successful! Redirecting to login...', 'success');
        
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
    }
}