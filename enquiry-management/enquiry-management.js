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
const ENQUIRIES_API = `${API_BASE}/enquiries`;
const AGENTS_API = `${API_BASE}/agents`;
const PROPERTIES_API = `${API_BASE}/properties`;

// Global variables
let currentEnquiries = [];
let currentPage = 1;
let itemsPerPage = 15;
let totalPages = 1;
let selectedEnquiries = new Set();
let selectedEnquiryId = null;
let showUnreadOnly = false;
let agentsList = [];

// Initialize enquiry management
document.addEventListener('DOMContentLoaded', function() {
    // Initialize sidebar
    initSidebar();
    
    // Load agents for dropdowns
    loadAgents();
    
    // Load enquiries
    loadEnquiries();
    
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
    // Mark all as read button
    const markAllReadBtn = document.getElementById('markAllReadBtn');
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener('click', markAllAsRead);
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }

    // Filter dropdowns
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    const priorityFilter = document.getElementById('priorityFilter');
    const dateFilter = document.getElementById('dateFilter');
    
    if (statusFilter) statusFilter.addEventListener('change', handleFilterChange);
    if (typeFilter) typeFilter.addEventListener('change', handleFilterChange);
    if (priorityFilter) priorityFilter.addEventListener('change', handleFilterChange);
    if (dateFilter) dateFilter.addEventListener('change', handleFilterChange);

    // Clear filters button
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }

    // Quick action buttons
    const assignToAgentBtn = document.getElementById('assignToAgentBtn');
    const bulkStatusBtn = document.getElementById('bulkStatusBtn');
    const exportBtn = document.getElementById('exportBtn');
    const toggleUnreadBtn = document.getElementById('toggleUnreadBtn');
    
    if (assignToAgentBtn) assignToAgentBtn.addEventListener('click', showBulkAssignModal);
    if (bulkStatusBtn) bulkStatusBtn.addEventListener('click', showBulkActionsModal);
    if (exportBtn) exportBtn.addEventListener('click', exportEnquiries);
    if (toggleUnreadBtn) toggleUnreadBtn.addEventListener('click', toggleUnreadFilter);

    // Modal controls
    const enquiryModal = document.getElementById('enquiryModal');
    const bulkActionsModal = document.getElementById('bulkActionsModal');
    const deleteModal = document.getElementById('deleteModal');
    
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelReplyBtn = document.getElementById('cancelReplyBtn');
    const cancelBulkBtn = document.getElementById('cancelBulkBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeEnquiryModal);
    if (cancelReplyBtn) cancelReplyBtn.addEventListener('click', closeEnquiryModal);
    if (cancelBulkBtn) cancelBulkBtn.addEventListener('click', closeBulkActionsModal);
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', confirmDeleteEnquiry);

    // Close modals when clicking outside
    if (enquiryModal) {
        enquiryModal.addEventListener('click', (e) => {
            if (e.target === enquiryModal) closeEnquiryModal();
        });
    }
    
    if (bulkActionsModal) {
        bulkActionsModal.addEventListener('click', (e) => {
            if (e.target === bulkActionsModal) closeBulkActionsModal();
        });
    }
    
    if (deleteModal) {
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) closeDeleteModal();
        });
    }

    // Bulk action form
    const bulkActionSelect = document.getElementById('bulkAction');
    if (bulkActionSelect) {
        bulkActionSelect.addEventListener('change', handleBulkActionChange);
    }

    const bulkActionsForm = document.getElementById('bulkActionsForm');
    if (bulkActionsForm) {
        bulkActionsForm.addEventListener('submit', handleBulkActionsSubmit);
    }

    // Reply form
    const replyForm = document.getElementById('replyForm');
    if (replyForm) {
        replyForm.addEventListener('submit', handleReplySubmit);
    }

    // Toggle thread button
    const toggleThreadBtn = document.getElementById('toggleThreadBtn');
    if (toggleThreadBtn) {
        toggleThreadBtn.addEventListener('click', toggleCommunicationThread);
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
        const response = await fetch(`${AGENTS_API}/get-All-Agents`);
        if (!response.ok) throw new Error('Failed to load agents');
        
        agentsList = await response.json() || [];
        
        // Populate agent dropdowns
        populateAgentDropdowns();
    } catch (error) {
        console.error('Error loading agents:', error);
    }
}

// Populate agent dropdowns
function populateAgentDropdowns() {
    // Main reply form dropdown
    const assignAgentSelect = document.getElementById('assignAgent');
    const bulkAgentSelect = document.getElementById('bulkAgent');
    
    if (assignAgentSelect) {
        assignAgentSelect.innerHTML = '<option value="">No Change</option>';
        agentsList.forEach(agent => {
            const option = document.createElement('option');
            option.value = agent.id;
            option.textContent = `${agent.name} - ${agent.email}`;
            assignAgentSelect.appendChild(option);
        });
    }
    
    if (bulkAgentSelect) {
        bulkAgentSelect.innerHTML = '<option value="">Select Agent...</option>';
        agentsList.forEach(agent => {
            const option = document.createElement('option');
            option.value = agent.id;
            option.textContent = `${agent.name} - ${agent.email}`;
            bulkAgentSelect.appendChild(option);
        });
    }
}

// Load enquiries
async function loadEnquiries() {
    try {
        showLoading();
        
        const response = await fetch(`${ENQUIRIES_API}/get-All-Enquiries`);
        if (!response.ok) throw new Error('Failed to load enquiries');
        
        const enquiries = await response.json();
        currentEnquiries = enquiries || [];
        
        applyFilters();
        updateStatistics();
        updateEnquiriesCount();
        displayEnquiries();
        setupPagination();
        
        hideLoading();
        
        if (enquiries.length === 0) {
            showEmptyState();
        }
    } catch (error) {
        console.error('Error loading enquiries:', error);
        showToast('Failed to load enquiries. Please try again.', 'error');
        hideLoading();
        showEmptyState();
    }
}

// Show loading state
function showLoading() {
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const enquiriesList = document.getElementById('enquiriesList');
    
    if (loadingState) loadingState.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');
    if (enquiriesList) enquiriesList.innerHTML = '';
}

// Hide loading state
function hideLoading() {
    const loadingState = document.getElementById('loadingState');
    if (loadingState) loadingState.classList.add('hidden');
}

// Show empty state
function showEmptyState() {
    const emptyState = document.getElementById('emptyState');
    const enquiriesList = document.getElementById('enquiriesList');
    
    if (emptyState) emptyState.classList.remove('hidden');
    if (enquiriesList) enquiriesList.innerHTML = '';
}

// Update statistics
function updateStatistics() {
    const filteredEnquiries = applyFilters(true); // Get all filtered enquiries for stats
    
    const totalEnquiries = filteredEnquiries.length;
    const unreadEnquiries = filteredEnquiries.filter(e => !e.isRead).length;
    const inProgressEnquiries = filteredEnquiries.filter(e => e.status === 'IN_PROGRESS').length;
    
    // Calculate resolved today
    const today = new Date().toISOString().split('T')[0];
    const resolvedToday = filteredEnquiries.filter(e => {
        if (e.status !== 'RESOLVED' && e.status !== 'CLOSED') return false;
        if (!e.resolvedDate) return false;
        const resolvedDate = new Date(e.resolvedDate).toISOString().split('T')[0];
        return resolvedDate === today;
    }).length;
    
    // Update statistics cards
    const totalEnquiriesElement = document.getElementById('totalEnquiries');
    const unreadEnquiriesElement = document.getElementById('unreadEnquiries');
    const inProgressEnquiriesElement = document.getElementById('inProgressEnquiries');
    const resolvedTodayElement = document.getElementById('resolvedToday');
    const enquiriesChangeElement = document.getElementById('enquiriesChange');
    
    if (totalEnquiriesElement) totalEnquiriesElement.textContent = totalEnquiries;
    if (unreadEnquiriesElement) unreadEnquiriesElement.textContent = unreadEnquiries;
    if (inProgressEnquiriesElement) inProgressEnquiriesElement.textContent = inProgressEnquiries;
    if (resolvedTodayElement) resolvedTodayElement.textContent = resolvedToday;
    
    if (enquiriesChangeElement) {
        // Mock change percentage
        const changePercent = Math.floor(Math.random() * 20) - 5;
        const changeText = changePercent >= 0 ? 
            `<i class="fas fa-arrow-up mr-1"></i>${changePercent}% from yesterday` :
            `<i class="fas fa-arrow-down mr-1"></i>${Math.abs(changePercent)}% from yesterday`;
        enquiriesChangeElement.innerHTML = changeText;
    }
}

// Apply filters
function applyFilters(forStats = false) {
    let filteredEnquiries = [...currentEnquiries];
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter').value;
    if (statusFilter) {
        filteredEnquiries = filteredEnquiries.filter(enquiry => 
            enquiry.status === statusFilter
        );
    }
    
    // Type filter
    const typeFilter = document.getElementById('typeFilter').value;
    if (typeFilter) {
        filteredEnquiries = filteredEnquiries.filter(enquiry => 
            enquiry.type === typeFilter
        );
    }
    
    // Priority filter
    const priorityFilter = document.getElementById('priorityFilter').value;
    if (priorityFilter) {
        filteredEnquiries = filteredEnquiries.filter(enquiry => 
            enquiry.priority === priorityFilter
        );
    }
    
    // Date filter
    const dateFilter = document.getElementById('dateFilter').value;
    if (dateFilter && !forStats) {
        const now = new Date();
        let startDate = new Date();
        
        switch(dateFilter) {
            case 'TODAY':
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'YESTERDAY':
                startDate.setDate(now.getDate() - 1);
                startDate.setHours(0, 0, 0, 0);
                const endDate = new Date(now);
                endDate.setHours(0, 0, 0, 0);
                filteredEnquiries = filteredEnquiries.filter(enquiry => {
                    const enquiryDate = new Date(enquiry.createdDate);
                    return enquiryDate >= startDate && enquiryDate < endDate;
                });
                break;
            case 'THIS_WEEK':
                startDate.setDate(now.getDate() - now.getDay());
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'THIS_MONTH':
                startDate.setDate(1);
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'LAST_MONTH':
                startDate.setMonth(now.getMonth() - 1, 1);
                startDate.setHours(0, 0, 0, 0);
                const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
                filteredEnquiries = filteredEnquiries.filter(enquiry => {
                    const enquiryDate = new Date(enquiry.createdDate);
                    return enquiryDate >= startDate && enquiryDate <= lastDay;
                });
                break;
        }
        
        if (dateFilter !== 'YESTERDAY' && dateFilter !== 'LAST_MONTH') {
            filteredEnquiries = filteredEnquiries.filter(enquiry => {
                const enquiryDate = new Date(enquiry.createdDate);
                return enquiryDate >= startDate;
            });
        }
    }
    
    // Unread filter
    if (showUnreadOnly && !forStats) {
        filteredEnquiries = filteredEnquiries.filter(enquiry => !enquiry.isRead);
    }
    
    // Search filter
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    if (searchTerm && !forStats) {
        filteredEnquiries = filteredEnquiries.filter(enquiry =>
            (enquiry.name && enquiry.name.toLowerCase().includes(searchTerm)) ||
            (enquiry.email && enquiry.email.toLowerCase().includes(searchTerm)) ||
            (enquiry.subject && enquiry.subject.toLowerCase().includes(searchTerm)) ||
            (enquiry.message && enquiry.message.toLowerCase().includes(searchTerm))
        );
    }
    
    return filteredEnquiries;
}

// Handle filter change
function handleFilterChange() {
    currentPage = 1;
    selectedEnquiries.clear();
    displayEnquiries();
    setupPagination();
    updateEnquiriesCount();
    updateStatistics();
}

// Handle search
function handleSearch() {
    currentPage = 1;
    selectedEnquiries.clear();
    displayEnquiries();
    setupPagination();
    updateEnquiriesCount();
    updateStatistics();
}

// Clear filters
function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('priorityFilter').value = '';
    document.getElementById('dateFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    currentPage = 1;
    selectedEnquiries.clear();
    displayEnquiries();
    setupPagination();
    updateEnquiriesCount();
    updateStatistics();
}

// Toggle unread filter
function toggleUnreadFilter() {
    showUnreadOnly = !showUnreadOnly;
    const toggleBtn = document.getElementById('toggleUnreadBtn');
    
    if (toggleBtn) {
        if (showUnreadOnly) {
            toggleBtn.innerHTML = '<i class="fas fa-filter mr-1"></i><span>Show All</span>';
            toggleBtn.classList.remove('text-blue-600');
            toggleBtn.classList.add('text-primary');
        } else {
            toggleBtn.innerHTML = '<i class="fas fa-filter mr-1"></i><span>Show Unread Only</span>';
            toggleBtn.classList.remove('text-primary');
            toggleBtn.classList.add('text-blue-600');
        }
    }
    
    currentPage = 1;
    displayEnquiries();
    setupPagination();
    updateEnquiriesCount();
    updateStatistics();
}

// Update enquiries count
function updateEnquiriesCount() {
    const filteredEnquiries = applyFilters();
    const countElement = document.getElementById('enquiriesCount');
    
    if (countElement) {
        const start = (currentPage - 1) * itemsPerPage + 1;
        const end = Math.min(currentPage * itemsPerPage, filteredEnquiries.length);
        
        if (filteredEnquiries.length === 0) {
            countElement.textContent = 'No enquiries found';
        } else {
            countElement.textContent = `Showing ${start}-${end} of ${filteredEnquiries.length} enquiries`;
            
            if (selectedEnquiries.size > 0) {
                countElement.textContent += ` • ${selectedEnquiries.size} selected`;
            }
        }
    }
}

// Display enquiries
function displayEnquiries() {
    const filteredEnquiries = applyFilters();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedEnquiries = filteredEnquiries.slice(startIndex, endIndex);
    
    displayEnquiryCards(paginatedEnquiries);
}

// Display enquiry cards
function displayEnquiryCards(enquiries) {
    const container = document.getElementById('enquiriesList');
    if (!container) return;
    
    if (enquiries.length === 0) {
        container.innerHTML = '';
        showEmptyState();
        return;
    }
    
    container.innerHTML = enquiries.map(enquiry => {
        // Format date
        const date = enquiry.createdDate ? 
            formatDateTime(new Date(enquiry.createdDate)) : 
            'N/A';
        
        // Status badge
        const statusText = enquiry.status || 'NEW';
        let statusClass = 'status-new';
        if (statusText === 'IN_PROGRESS') statusClass = 'status-in-progress';
        if (statusText === 'RESOLVED') statusClass = 'status-resolved';
        if (statusText === 'CLOSED') statusClass = 'status-closed';
        
        // Priority badge
        const priorityText = enquiry.priority || 'MEDIUM';
        let priorityClass = 'priority-medium';
        if (priorityText === 'HIGH') priorityClass = 'priority-high';
        if (priorityText === 'LOW') priorityClass = 'priority-low';
        
        // Type badge
        const typeText = enquiry.type || 'GENERAL';
        let typeClass = 'type-general';
        if (typeText === 'PROPERTY') typeClass = 'type-property';
        if (typeText === 'AGENT') typeClass = 'type-agent';
        if (typeText === 'SERVICE') typeClass = 'type-service';
        if (typeText === 'FEEDBACK') typeClass = 'type-feedback';
        
        // Check if unread
        const isUnread = !enquiry.isRead;
        const isSelected = selectedEnquiries.has(enquiry.id);
        const isHighPriority = enquiry.priority === 'HIGH';
        
        // Build enquiry card classes
        let cardClasses = 'enquiry-card bg-white rounded-lg shadow-sm p-4 cursor-pointer border';
        if (isUnread) cardClasses += ' unread';
        if (isHighPriority) cardClasses += ' high-priority';
        if (isSelected) cardClasses += ' border-primary';
        
        // Truncate message for preview
        const messagePreview = enquiry.message ? 
            (enquiry.message.length > 150 ? enquiry.message.substring(0, 150) + '...' : enquiry.message) : 
            'No message';
        
        return `
            <div class="${cardClasses}" onclick="viewEnquiry('${enquiry.id}')" data-enquiry-id="${enquiry.id}">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <div class="flex items-start space-x-3">
                            <input type="checkbox" 
                                   class="mt-1 h-4 w-4 text-primary rounded focus:ring-primary" 
                                   onclick="event.stopPropagation(); toggleEnquirySelection('${enquiry.id}', this)"
                                   ${isSelected ? 'checked' : ''}>
                            
                            <div class="flex-1">
                                <div class="flex items-center justify-between mb-2">
                                    <div class="flex items-center space-x-2">
                                        <h4 class="font-semibold text-gray-800">${enquiry.name || 'Anonymous'}</h4>
                                        ${isUnread ? '<span class="unread-indicator"></span>' : ''}
                                    </div>
                                    <div class="flex items-center space-x-2">
                                        <span class="type-badge ${typeClass}">${typeText.replace('_', ' ')}</span>
                                        <span class="priority-badge ${priorityClass}">${priorityText}</span>
                                        <span class="status-badge ${statusClass}">${statusText.replace('_', ' ')}</span>
                                    </div>
                                </div>
                                
                                <h5 class="font-medium text-gray-700 mb-1">${enquiry.subject || 'No Subject'}</h5>
                                <p class="text-gray-600 text-sm mb-3 line-clamp-2">${messagePreview}</p>
                                
                                <div class="flex items-center justify-between text-sm text-gray-500">
                                    <div class="flex items-center space-x-4">
                                        <span><i class="fas fa-envelope mr-1"></i>${enquiry.email || 'No email'}</span>
                                        ${enquiry.phone ? `<span><i class="fas fa-phone mr-1"></i>${enquiry.phone}</span>` : ''}
                                    </div>
                                    <div class="flex items-center space-x-2">
                                        <span><i class="far fa-clock mr-1"></i>${date}</span>
                                        ${enquiry.propertyId ? '<span class="text-blue-600"><i class="fas fa-home mr-1"></i>Property</span>' : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="ml-4 flex items-center space-x-2">
                        <button onclick="event.stopPropagation(); markAsRead('${enquiry.id}')" 
                                class="p-2 text-gray-400 hover:text-blue-600" title="Mark as read">
                            <i class="fas fa-check"></i>
                        </button>
                        <button onclick="event.stopPropagation(); deleteEnquiryPrompt('${enquiry.id}')" 
                                class="p-2 text-gray-400 hover:text-red-600" title="Delete">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Format date time
function formatDateTime(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 60) {
        return `${diffMins}m ago`;
    } else if (diffHours < 24) {
        return `${diffHours}h ago`;
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays}d ago`;
    } else {
        return date.toLocaleDateString();
    }
}

// Setup pagination
function setupPagination() {
    const filteredEnquiries = applyFilters();
    totalPages = Math.ceil(filteredEnquiries.length / itemsPerPage);
    
    const paginationContainer = document.getElementById('paginationContainer');
    const pageNumbers = document.getElementById('pageNumbers');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (filteredEnquiries.length <= itemsPerPage) {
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
    displayEnquiries();
    setupPagination();
    updateEnquiriesCount();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Toggle enquiry selection
function toggleEnquirySelection(enquiryId, checkbox) {
    if (checkbox.checked) {
        selectedEnquiries.add(enquiryId);
    } else {
        selectedEnquiries.delete(enquiryId);
    }
    
    updateEnquiriesCount();
}

// Select all enquiries on current page
function selectAllOnPage() {
    const filteredEnquiries = applyFilters();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedEnquiries = filteredEnquiries.slice(startIndex, endIndex);
    
    paginatedEnquiries.forEach(enquiry => {
        selectedEnquiries.add(enquiry.id);
    });
    
    // Update checkboxes
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = true;
    });
    
    updateEnquiriesCount();
}

// Clear all selections
function clearAllSelections() {
    selectedEnquiries.clear();
    
    // Update checkboxes
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    updateEnquiriesCount();
}

// Mark enquiry as read
async function markAsRead(enquiryId) {
    try {
        const response = await fetch(`${ENQUIRIES_API}/mark-As-Read/${enquiryId}`, {
            method: 'PUT'
        });
        
        if (!response.ok) throw new Error('Failed to mark as read');
        
        // Update local data
        const enquiry = currentEnquiries.find(e => e.id === enquiryId);
        if (enquiry) {
            enquiry.isRead = true;
        }
        
        // Update display
        displayEnquiries();
        updateStatistics();
        
        showToast('Enquiry marked as read', 'success');
    } catch (error) {
        console.error('Error marking enquiry as read:', error);
        showToast('Failed to mark as read', 'error');
    }
}

// Mark all as read
async function markAllAsRead() {
    try {
        const response = await fetch(`${ENQUIRIES_API}/mark-All-As-Read`, {
            method: 'PUT'
        });
        
        if (!response.ok) throw new Error('Failed to mark all as read');
        
        // Update local data
        currentEnquiries.forEach(enquiry => {
            enquiry.isRead = true;
        });
        
        // Update display
        displayEnquiries();
        updateStatistics();
        
        showToast('All enquiries marked as read', 'success');
    } catch (error) {
        console.error('Error marking all as read:', error);
        showToast('Failed to mark all as read', 'error');
    }
}

// View enquiry details
async function viewEnquiry(enquiryId) {
    try {
        const response = await fetch(`${ENQUIRIES_API}/get-Enquiry-By-Id/${enquiryId}`);
        if (!response.ok) throw new Error('Failed to fetch enquiry');
        
        const enquiry = await response.json();
        selectedEnquiryId = enquiryId;
        
        // Mark as read if unread
        if (!enquiry.isRead) {
            await markAsRead(enquiryId);
        }
        
        // Update modal title
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.textContent = enquiry.subject || 'Enquiry Details';
        
        // Update badges
        const enquiryIdBadge = document.getElementById('enquiryIdBadge');
        const enquiryStatusBadge = document.getElementById('enquiryStatusBadge');
        const enquiryPriorityBadge = document.getElementById('enquiryPriorityBadge');
        
        if (enquiryIdBadge) enquiryIdBadge.textContent = `#${enquiry.id || '--'}`;
        if (enquiryStatusBadge) {
            const statusText = enquiry.status || 'NEW';
            let statusClass = 'status-new';
            if (statusText === 'IN_PROGRESS') statusClass = 'status-in-progress';
            if (statusText === 'RESOLVED') statusClass = 'status-resolved';
            if (statusText === 'CLOSED') statusClass = 'status-closed';
            
            enquiryStatusBadge.textContent = statusText.replace('_', ' ');
            enquiryStatusBadge.className = `status-badge ${statusClass}`;
        }
        if (enquiryPriorityBadge) {
            const priorityText = enquiry.priority || 'MEDIUM';
            let priorityClass = 'priority-medium';
            if (priorityText === 'HIGH') priorityClass = 'priority-high';
            if (priorityText === 'LOW') priorityClass = 'priority-low';
            
            enquiryPriorityBadge.textContent = priorityText;
            enquiryPriorityBadge.className = `priority-badge ${priorityClass}`;
        }
        
        // Update customer info
        document.getElementById('customerName').textContent = enquiry.name || '--';
        document.getElementById('customerEmail').textContent = enquiry.email || '--';
        document.getElementById('customerPhone').textContent = enquiry.phone || '--';
        
        // Update enquiry info
        document.getElementById('enquiryType').textContent = enquiry.type || '--';
        document.getElementById('enquiryDate').textContent = enquiry.createdDate ? 
            new Date(enquiry.createdDate).toLocaleString() : '--';
        document.getElementById('enquirySource').textContent = enquiry.source || 'Website';
        document.getElementById('enquirySubject').textContent = enquiry.subject || '--';
        document.getElementById('enquiryMessage').textContent = enquiry.message || '--';
        
        // Set enquiry ID in reply form
        document.getElementById('enquiryId').value = enquiryId;
        
        // Load attachments if any
        if (enquiry.attachments && enquiry.attachments.length > 0) {
            document.getElementById('attachmentsSection').classList.remove('hidden');
            const attachmentsList = document.getElementById('attachmentsList');
            attachmentsList.innerHTML = enquiry.attachments.map((att, index) => `
                <div class="attachment-badge" onclick="downloadAttachment('${enquiryId}', ${index})">
                    <i class="fas fa-paperclip mr-2"></i>
                    <span>${att.name || `Attachment ${index + 1}`}</span>
                </div>
            `).join('');
        } else {
            document.getElementById('attachmentsSection').classList.add('hidden');
        }
        
        // Load property/agent reference if applicable
        if (enquiry.propertyId || enquiry.agentId) {
            document.getElementById('referenceSection').classList.remove('hidden');
            const referenceDetails = document.getElementById('referenceDetails');
            
            if (enquiry.propertyId) {
                referenceDetails.innerHTML = `
                    <div class="flex items-center">
                        <i class="fas fa-home text-blue-600 mr-3"></i>
                        <div>
                            <p class="font-medium">Property Inquiry</p>
                            <p class="text-sm text-gray-600">Property ID: ${enquiry.propertyId}</p>
                        </div>
                    </div>
                `;
            } else if (enquiry.agentId) {
                // Try to get agent name
                let agentName = 'Unknown Agent';
                const agent = agentsList.find(a => a.id === enquiry.agentId);
                if (agent) agentName = agent.name;
                
                referenceDetails.innerHTML = `
                    <div class="flex items-center">
                        <i class="fas fa-user-tie text-blue-600 mr-3"></i>
                        <div>
                            <p class="font-medium">Agent Inquiry</p>
                            <p class="text-sm text-gray-600">Agent: ${agentName}</p>
                        </div>
                    </div>
                `;
            }
        } else {
            document.getElementById('referenceSection').classList.add('hidden');
        }
        
        // Load communication thread
        await loadCommunicationThread(enquiryId);
        
        // Show modal
        const modal = document.getElementById('enquiryModal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        console.error('Error viewing enquiry:', error);
        showToast('Failed to load enquiry details', 'error');
    }
}

// Load communication thread
async function loadCommunicationThread(enquiryId) {
    try {
        // First load enquiry responses
        const response = await fetch(`${ENQUIRIES_API}/get-Enquiry-Responses/${enquiryId}`);
        let responses = [];
        
        if (response.ok) {
            responses = await response.json();
        }
        
        // Get the original enquiry to include in thread
        const enquiryResponse = await fetch(`${ENQUIRIES_API}/get-Enquiry-By-Id/${enquiryId}`);
        if (enquiryResponse.ok) {
            const enquiry = await enquiryResponse.json();
            
            // Create thread with original enquiry as first message
            const thread = [
                {
                    id: enquiry.id,
                    message: enquiry.message,
                    sender: 'CUSTOMER',
                    createdAt: enquiry.createdDate,
                    isInternal: false
                },
                ...responses
            ];
            
            // Sort by date
            thread.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            
            // Display thread
            const threadContainer = document.getElementById('communicationThread');
            if (threadContainer) {
                if (thread.length === 0) {
                    threadContainer.innerHTML = `
                        <div class="text-center text-gray-500 py-4">
                            <i class="fas fa-comments text-2xl mb-2"></i>
                            <p>No communication yet</p>
                        </div>
                    `;
                } else {
                    threadContainer.innerHTML = thread.map(msg => {
                        const isOutgoing = msg.sender === 'ADMIN' || msg.isInternal;
                        const senderName = isOutgoing ? 'Admin' : (msg.name || 'Customer');
                        const time = msg.createdAt ? 
                            new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 
                            '';
                        
                        return `
                            <div class="flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}">
                                <div class="message-bubble ${isOutgoing ? 'message-outgoing' : 'message-incoming'}">
                                    <p class="text-sm mb-1">${msg.message}</p>
                                    <div class="text-xs opacity-75 flex justify-between items-center">
                                        <span>${senderName}</span>
                                        <span>${time}</span>
                                    </div>
                                </div>
                            </div>
                        `;
                    }).join('');
                    
                    // Scroll to bottom
                    threadContainer.scrollTop = threadContainer.scrollHeight;
                }
            }
        }
    } catch (error) {
        console.error('Error loading communication thread:', error);
        const threadContainer = document.getElementById('communicationThread');
        if (threadContainer) {
            threadContainer.innerHTML = `
                <div class="text-center text-red-500 py-4">
                    <i class="fas fa-exclamation-circle"></i>
                    <p>Failed to load communication thread</p>
                </div>
            `;
        }
    }
}

// Toggle communication thread visibility
function toggleCommunicationThread() {
    const threadContainer = document.getElementById('communicationThread');
    const toggleBtn = document.getElementById('toggleThreadBtn');
    
    if (threadContainer && toggleBtn) {
        if (threadContainer.classList.contains('hidden')) {
            threadContainer.classList.remove('hidden');
            toggleBtn.innerHTML = '<i class="fas fa-chevron-up"></i> Collapse';
        } else {
            threadContainer.classList.add('hidden');
            toggleBtn.innerHTML = '<i class="fas fa-chevron-down"></i> Expand';
        }
    }
}

// Download attachment
async function downloadAttachment(enquiryId, attachmentIndex) {
    try {
        const response = await fetch(`${ENQUIRIES_API}/download-Attachment/${enquiryId}/${attachmentIndex}`);
        if (!response.ok) throw new Error('Failed to download attachment');
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attachment-${enquiryId}-${attachmentIndex + 1}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Error downloading attachment:', error);
        showToast('Failed to download attachment', 'error');
    }
}

// Handle reply submission
async function handleReplySubmit(e) {
    e.preventDefault();
    
    const enquiryId = document.getElementById('enquiryId').value;
    const replyMessage = document.getElementById('replyMessage').value.trim();
    const updateStatus = document.getElementById('updateStatus').value;
    const assignAgent = document.getElementById('assignAgent').value;
    const sendEmailCopy = document.getElementById('sendEmailCopy').checked;
    
    if (!replyMessage) {
        showToast('Please enter a response message', 'error');
        return;
    }
    
    // Prepare request data
    const requestData = {
        enquiryId: enquiryId,
        response: replyMessage,
        sendEmail: sendEmailCopy
    };
    
    if (updateStatus) {
        requestData.status = updateStatus;
    }
    
    if (assignAgent) {
        requestData.assignedAgentId = assignAgent;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${ENQUIRIES_API}/add-Response`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to send reply: ${errorText}`);
        }
        
        const result = await response.json();
        
        // Clear reply form
        document.getElementById('replyMessage').value = '';
        document.getElementById('updateStatus').value = '';
        document.getElementById('assignAgent').value = '';
        
        // Reload communication thread
        await loadCommunicationThread(enquiryId);
        
        // Reload enquiries list to update status
        await loadEnquiries();
        
        showToast('Reply sent successfully!', 'success');
        
    } catch (error) {
        console.error('Error sending reply:', error);
        showToast(`Failed to send reply: ${error.message}`, 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Show bulk actions modal
function showBulkActionsModal() {
    if (selectedEnquiries.size === 0) {
        showToast('Please select at least one enquiry', 'error');
        return;
    }
    
    // Update selected count
    const selectedCount = document.getElementById('selectedCount');
    if (selectedCount) {
        selectedCount.textContent = selectedEnquiries.size;
    }
    
    // Reset form
    const form = document.getElementById('bulkActionsForm');
    if (form) form.reset();
    
    // Hide extra fields
    document.getElementById('bulkStatusField').classList.add('hidden');
    document.getElementById('bulkAgentField').classList.add('hidden');
    
    // Show modal
    const modal = document.getElementById('bulkActionsModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Show bulk assign modal
function showBulkAssignModal() {
    if (selectedEnquiries.size === 0) {
        showToast('Please select at least one enquiry', 'error');
        return;
    }
    
    // Update selected count
    const selectedCount = document.getElementById('selectedCount');
    if (selectedCount) {
        selectedCount.textContent = selectedEnquiries.size;
    }
    
    // Set action to assign agent
    document.getElementById('bulkAction').value = 'ASSIGN_AGENT';
    handleBulkActionChange({ target: document.getElementById('bulkAction') });
    
    // Show modal
    const modal = document.getElementById('bulkActionsModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Handle bulk action change
function handleBulkActionChange(e) {
    const action = e.target.value;
    
    // Hide all extra fields
    document.getElementById('bulkStatusField').classList.add('hidden');
    document.getElementById('bulkAgentField').classList.add('hidden');
    
    // Show relevant field
    if (action === 'UPDATE_STATUS') {
        document.getElementById('bulkStatusField').classList.remove('hidden');
    } else if (action === 'ASSIGN_AGENT') {
        document.getElementById('bulkAgentField').classList.remove('hidden');
    }
}

// Handle bulk actions submission
async function handleBulkActionsSubmit(e) {
    e.preventDefault();
    
    const action = document.getElementById('bulkAction').value;
    const newStatus = document.getElementById('bulkNewStatus').value;
    const agentId = document.getElementById('bulkAgent').value;
    
    if (!action) {
        showToast('Please select an action', 'error');
        return;
    }
    
    if (action === 'UPDATE_STATUS' && !newStatus) {
        showToast('Please select a status', 'error');
        return;
    }
    
    if (action === 'ASSIGN_AGENT' && !agentId) {
        showToast('Please select an agent', 'error');
        return;
    }
    
    // Prepare request data
    const enquiryIds = Array.from(selectedEnquiries);
    const requestData = {
        enquiryIds: enquiryIds,
        action: action
    };
    
    if (newStatus) requestData.status = newStatus;
    if (agentId) requestData.agentId = agentId;
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${ENQUIRIES_API}/bulk-Update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestData)
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to process bulk action: ${errorText}`);
        }
        
        const result = await response.json();
        
        // Close modal
        closeBulkActionsModal();
        
        // Clear selections
        clearAllSelections();
        
        // Reload enquiries
        await loadEnquiries();
        
        showToast(`Bulk action completed: ${result.processedCount} enquiries updated`, 'success');
        
    } catch (error) {
        console.error('Error processing bulk action:', error);
        showToast(`Failed to process bulk action: ${error.message}`, 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Export enquiries to CSV
async function exportEnquiries() {
    try {
        const filteredEnquiries = applyFilters();
        
        if (filteredEnquiries.length === 0) {
            showToast('No enquiries to export', 'error');
            return;
        }
        
        // Create CSV content
        const headers = ['ID', 'Name', 'Email', 'Phone', 'Subject', 'Type', 'Status', 'Priority', 'Date', 'Message'];
        const csvRows = [
            headers.join(','),
            ...filteredEnquiries.map(enquiry => [
                enquiry.id || '',
                `"${(enquiry.name || '').replace(/"/g, '""')}"`,
                enquiry.email || '',
                enquiry.phone || '',
                `"${(enquiry.subject || '').replace(/"/g, '""')}"`,
                enquiry.type || '',
                enquiry.status || '',
                enquiry.priority || '',
                enquiry.createdDate ? new Date(enquiry.createdDate).toISOString() : '',
                `"${(enquiry.message || '').replace(/"/g, '""')}"`
            ].join(','))
        ];
        
        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const date = new Date().toISOString().split('T')[0];
        a.href = url;
        a.download = `enquiries_${date}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        showToast(`Exported ${filteredEnquiries.length} enquiries to CSV`, 'success');
    } catch (error) {
        console.error('Error exporting enquiries:', error);
        showToast('Failed to export enquiries', 'error');
    }
}

// Delete enquiry prompt
function deleteEnquiryPrompt(enquiryId) {
    selectedEnquiryId = enquiryId;
    
    // Update modal message based on single or bulk delete
    const deleteModalTitle = document.getElementById('deleteModalTitle');
    const deleteModalMessage = document.getElementById('deleteModalMessage');
    
    if (selectedEnquiries.size > 0) {
        deleteModalTitle.textContent = 'Delete Selected Enquiries';
        deleteModalMessage.textContent = `Are you sure you want to delete ${selectedEnquiries.size} selected enquiries? This action cannot be undone.`;
    } else {
        deleteModalTitle.textContent = 'Delete Enquiry';
        deleteModalMessage.textContent = 'Are you sure you want to delete this enquiry? This action cannot be undone.';
    }
    
    // Show modal
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Confirm delete enquiry
async function confirmDeleteEnquiry() {
    try {
        let response;
        
        if (selectedEnquiries.size > 0) {
            // Bulk delete
            const enquiryIds = Array.from(selectedEnquiries);
            response = await fetch(`${ENQUIRIES_API}/bulk-Delete`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ enquiryIds: enquiryIds })
            });
        } else {
            // Single delete
            response = await fetch(`${ENQUIRIES_API}/delete-Enquiry/${selectedEnquiryId}`, {
                method: 'DELETE'
            });
        }
        
        if (!response.ok) throw new Error('Failed to delete enquiry(s)');
        
        closeDeleteModal();
        
        // Clear selections if bulk delete
        if (selectedEnquiries.size > 0) {
            clearAllSelections();
        }
        
        // Reload enquiries
        await loadEnquiries();
        
        showToast('Enquiry(s) deleted successfully!', 'success');
        selectedEnquiryId = null;
        
    } catch (error) {
        console.error('Error deleting enquiry:', error);
        showToast('Failed to delete enquiry(s)', 'error');
    }
}

// Close enquiry modal
function closeEnquiryModal() {
    const modal = document.getElementById('enquiryModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close bulk actions modal
function closeBulkActionsModal() {
    const modal = document.getElementById('bulkActionsModal');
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
    selectedEnquiryId = null;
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