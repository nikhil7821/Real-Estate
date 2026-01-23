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
const PROPERTIES_API = `${API_BASE}/properties`;
const AGENTS_API = `${API_BASE}/agents`;

// Global variables
let currentProperties = [];
let currentPage = 1;
let itemsPerPage = 10;
let totalPages = 1;
let isListView = true;
let selectedPropertyId = null;
let propertyImages = [];

// Initialize property management
document.addEventListener('DOMContentLoaded', function() {
    // Initialize sidebar
    initSidebar();
    
    // Load agents for dropdown
    loadAgents();
    
    // Load properties
    loadProperties();
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize Select2 for agent dropdown
    $('#agentId').select2({
        placeholder: "Select Agent",
        allowClear: true
    });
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
    // Add property button
    const addPropertyBtn = document.getElementById('addPropertyBtn');
    if (addPropertyBtn) {
        addPropertyBtn.addEventListener('click', openAddModal);
    }

    // View toggle buttons
    const listViewBtn = document.getElementById('listViewBtn');
    const gridViewBtn = document.getElementById('gridViewBtn');
    
    if (listViewBtn && gridViewBtn) {
        listViewBtn.addEventListener('click', () => toggleView(true));
        gridViewBtn.addEventListener('click', () => toggleView(false));
    }

    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(handleSearch, 300));
    }

    // Filter dropdowns
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');
    const priceRangeFilter = document.getElementById('priceRangeFilter');
    
    if (statusFilter) statusFilter.addEventListener('change', handleFilterChange);
    if (typeFilter) typeFilter.addEventListener('change', handleFilterChange);
    if (priceRangeFilter) priceRangeFilter.addEventListener('change', handleFilterChange);

    // Clear filters button
    const clearFiltersBtn = document.getElementById('clearFilters');
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }

    // Image upload area
    const imageUploadArea = document.getElementById('imageUploadArea');
    const propertyImagesInput = document.getElementById('propertyImages');
    
    if (imageUploadArea && propertyImagesInput) {
        imageUploadArea.addEventListener('click', () => propertyImagesInput.click());
        propertyImagesInput.addEventListener('change', handleImageUpload);
        
        // Drag and drop functionality
        imageUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            imageUploadArea.classList.add('border-primary', 'bg-blue-50');
        });
        
        imageUploadArea.addEventListener('dragleave', () => {
            imageUploadArea.classList.remove('border-primary', 'bg-blue-50');
        });
        
        imageUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            imageUploadArea.classList.remove('border-primary', 'bg-blue-50');
            
            if (e.dataTransfer.files.length > 0) {
                propertyImagesInput.files = e.dataTransfer.files;
                handleImageUpload({ target: propertyImagesInput });
            }
        });
    }

    // Modal controls
    const modal = document.getElementById('propertyModal');
    const viewModal = document.getElementById('viewPropertyModal');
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
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', confirmDeleteProperty);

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
    const propertyForm = document.getElementById('propertyForm');
    if (propertyForm) {
        propertyForm.addEventListener('submit', handleFormSubmit);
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

// Load agents for dropdown
async function loadAgents() {
    try {
        const response = await fetch(`${AGENTS_API}/get-All-Agents`);
        if (!response.ok) throw new Error('Failed to load agents');
        
        const agents = await response.json();
        const agentSelect = document.getElementById('agentId');
        
        if (agentSelect && agents && agents.length > 0) {
            // Clear existing options except the first one
            agentSelect.innerHTML = '<option value="">Select Agent</option>';
            
            agents.forEach(agent => {
                const option = document.createElement('option');
                option.value = agent.id;
                option.textContent = `${agent.name} - ${agent.email}`;
                agentSelect.appendChild(option);
            });
            
            // Refresh Select2
            $('#agentId').trigger('change');
        }
    } catch (error) {
        console.error('Error loading agents:', error);
    }
}

// Load properties
async function loadProperties() {
    try {
        showLoading();
        
        const response = await fetch(`${PROPERTIES_API}/get-All-Properties`);
        if (!response.ok) throw new Error('Failed to load properties');
        
        const properties = await response.json();
        currentProperties = properties || [];
        
        applyFilters();
        updatePropertiesCount();
        displayProperties();
        setupPagination();
        
        hideLoading();
        
        if (properties.length === 0) {
            showEmptyState();
        }
    } catch (error) {
        console.error('Error loading properties:', error);
        showToast('Failed to load properties. Please try again.', 'error');
        hideLoading();
        showEmptyState();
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

// Apply filters
function applyFilters() {
    let filteredProperties = [...currentProperties];
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter').value;
    if (statusFilter) {
        filteredProperties = filteredProperties.filter(property => 
            property.status === statusFilter
        );
    }
    
    // Type filter
    const typeFilter = document.getElementById('typeFilter').value;
    if (typeFilter) {
        filteredProperties = filteredProperties.filter(property => 
            property.propertyType === typeFilter
        );
    }
    
    // Price range filter
    const priceRange = document.getElementById('priceRangeFilter').value;
    if (priceRange) {
        const [min, max] = priceRange.split('-');
        filteredProperties = filteredProperties.filter(property => {
            const price = parseFloat(property.price) || 0;
            if (max === '+') {
                return price >= parseFloat(min);
            }
            return price >= parseFloat(min) && price <= parseFloat(max);
        });
    }
    
    // Search filter
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    if (searchTerm) {
        filteredProperties = filteredProperties.filter(property =>
            (property.title && property.title.toLowerCase().includes(searchTerm)) ||
            (property.address && property.address.toLowerCase().includes(searchTerm)) ||
            (property.city && property.city.toLowerCase().includes(searchTerm))
        );
    }
    
    return filteredProperties;
}

// Handle filter change
function handleFilterChange() {
    currentPage = 1;
    displayProperties();
    setupPagination();
    updatePropertiesCount();
}

// Handle search
function handleSearch() {
    currentPage = 1;
    displayProperties();
    setupPagination();
    updatePropertiesCount();
}

// Clear filters
function clearFilters() {
    document.getElementById('statusFilter').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('priceRangeFilter').value = '';
    document.getElementById('searchInput').value = '';
    
    currentPage = 1;
    displayProperties();
    setupPagination();
    updatePropertiesCount();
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
    
    displayProperties();
}

// Update properties count
function updatePropertiesCount() {
    const filteredProperties = applyFilters();
    const countElement = document.getElementById('propertiesCount');
    
    if (countElement) {
        const start = (currentPage - 1) * itemsPerPage + 1;
        const end = Math.min(currentPage * itemsPerPage, filteredProperties.length);
        
        if (filteredProperties.length === 0) {
            countElement.textContent = 'No properties found';
        } else {
            countElement.textContent = `Showing ${start}-${end} of ${filteredProperties.length} properties`;
        }
    }
}

// Display properties
function displayProperties() {
    const filteredProperties = applyFilters();
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedProperties = filteredProperties.slice(startIndex, endIndex);
    
    if (isListView) {
        displayListProperties(paginatedProperties);
    } else {
        displayGridProperties(paginatedProperties);
    }
}

// Display properties in list view
function displayListProperties(properties) {
    const tableBody = document.getElementById('propertiesTableBody');
    if (!tableBody) return;
    
    if (properties.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="px-6 py-12 text-center text-gray-500">
                    <i class="fas fa-home text-3xl mb-3 block text-gray-300"></i>
                    No properties found
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = properties.map(property => {
        // Format price
        const price = property.price ? 
            `$${parseFloat(property.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 
            'N/A';
        
        // Status badge
        const statusText = property.status || 'AVAILABLE';
        let statusClass = 'status-available';
        if (statusText === 'RENTED') statusClass = 'status-rented';
        if (statusText === 'SOLD') statusClass = 'status-sold';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Format date
        const date = property.createdDate ? 
            new Date(property.createdDate).toLocaleDateString() : 
            'N/A';
        
        // Property type
        const type = property.propertyType || 'N/A';
        
        // Get first image for preview
        const imageUrl = property.images && property.images.length > 0 ? 
            `${PROPERTIES_API}/get-image/${property.id}/0` : 
            'https://via.placeholder.com/80x60?text=No+Image';
        
        return `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="flex-shrink-0 h-12 w-16">
                            <img class="h-12 w-16 rounded object-cover" src="${imageUrl}" alt="${property.title}">
                        </div>
                        <div class="ml-4">
                            <div class="text-sm font-medium text-gray-900">${property.title || 'Untitled Property'}</div>
                            <div class="text-sm text-gray-500">${property.address || 'No address'}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ${type}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${price}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ${date}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div class="flex space-x-2">
                        <button onclick="viewProperty('${property.id}')" class="text-blue-600 hover:text-blue-900" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button onclick="editProperty('${property.id}')" class="text-green-600 hover:text-green-900" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deletePropertyPrompt('${property.id}')" class="text-red-600 hover:text-red-900" title="Delete">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Display properties in grid view
function displayGridProperties(properties) {
    const gridView = document.getElementById('gridView');
    if (!gridView) return;
    
    if (properties.length === 0) {
        gridView.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-home text-3xl mb-3 block text-gray-300"></i>
                <p class="text-gray-500">No properties found</p>
            </div>
        `;
        return;
    }
    
    gridView.innerHTML = properties.map(property => {
        // Format price
        const price = property.price ? 
            `$${parseFloat(property.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 
            'N/A';
        
        // Status badge
        const statusText = property.status || 'AVAILABLE';
        let statusClass = 'status-available';
        if (statusText === 'RENTED') statusClass = 'status-rented';
        if (statusText === 'SOLD') statusClass = 'status-sold';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Get first image for preview
        const imageUrl = property.images && property.images.length > 0 ? 
            `${PROPERTIES_API}/get-image/${property.id}/0` : 
            'https://via.placeholder.com/400x300?text=No+Image';
        
        // Property features summary
        const bedrooms = property.bedrooms || 'N/A';
        const bathrooms = property.bathrooms || 'N/A';
        const area = property.area ? `${property.area} sq ft` : 'N/A';
        
        return `
            <div class="bg-white rounded-lg shadow-sm overflow-hidden property-card">
                <div class="relative">
                    <img src="${imageUrl}" alt="${property.title}" class="w-full h-48 object-cover">
                    <div class="absolute top-3 right-3">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </div>
                </div>
                <div class="p-4">
                    <h4 class="font-semibold text-lg text-gray-800 mb-2 truncate">${property.title || 'Untitled Property'}</h4>
                    <p class="text-gray-600 text-sm mb-3 truncate">
                        <i class="fas fa-map-marker-alt text-gray-400 mr-1"></i>
                        ${property.address || 'No address'}
                    </p>
                    <div class="flex items-center justify-between mb-4">
                        <div class="text-primary font-bold text-xl">${price}</div>
                        <div class="text-sm text-gray-500">${property.propertyType || 'N/A'}</div>
                    </div>
                    <div class="flex items-center justify-between text-sm text-gray-500 border-t border-gray-100 pt-3">
                        <div class="flex items-center">
                            <i class="fas fa-bed text-gray-400 mr-1"></i>
                            <span>${bedrooms}</span>
                        </div>
                        <div class="flex items-center">
                            <i class="fas fa-bath text-gray-400 mr-1"></i>
                            <span>${bathrooms}</span>
                        </div>
                        <div class="flex items-center">
                            <i class="fas fa-vector-square text-gray-400 mr-1"></i>
                            <span>${area}</span>
                        </div>
                    </div>
                    <div class="mt-4 flex justify-between space-x-2">
                        <button onclick="viewProperty('${property.id}')" class="flex-1 bg-blue-50 text-blue-600 hover:bg-blue-100 py-2 rounded-lg text-sm font-medium">
                            <i class="fas fa-eye mr-1"></i> View
                        </button>
                        <button onclick="editProperty('${property.id}')" class="flex-1 bg-green-50 text-green-600 hover:bg-green-100 py-2 rounded-lg text-sm font-medium">
                            <i class="fas fa-edit mr-1"></i> Edit
                        </button>
                        <button onclick="deletePropertyPrompt('${property.id}')" class="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-medium">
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
    const filteredProperties = applyFilters();
    totalPages = Math.ceil(filteredProperties.length / itemsPerPage);
    
    const paginationContainer = document.getElementById('paginationContainer');
    const pageNumbers = document.getElementById('pageNumbers');
    const prevPageBtn = document.getElementById('prevPage');
    const nextPageBtn = document.getElementById('nextPage');
    
    if (filteredProperties.length <= itemsPerPage) {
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
    displayProperties();
    setupPagination();
    updatePropertiesCount();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Open add property modal
function openAddModal() {
    const modal = document.getElementById('propertyModal');
    const modalTitle = document.getElementById('modalTitle');
    
    if (modalTitle) modalTitle.textContent = 'Add New Property';
    
    // Reset form
    const form = document.getElementById('propertyForm');
    if (form) form.reset();
    
    // Reset images
    propertyImages = [];
    updateImagePreview();
    
    // Reset Select2
    $('#agentId').val('').trigger('change');
    
    // Show modal
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Open edit property modal
async function editProperty(propertyId) {
    try {
        const response = await fetch(`${PROPERTIES_API}/get-Property-By-Id/${propertyId}`);
        if (!response.ok) throw new Error('Failed to fetch property');
        
        const property = await response.json();
        
        // Set modal title
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.textContent = 'Edit Property';
        
        // Fill form with property data
        document.getElementById('propertyId').value = property.id;
        document.getElementById('propertyTitle').value = property.title || '';
        document.getElementById('propertyType').value = property.propertyType || '';
        document.getElementById('propertyStatus').value = property.status || 'AVAILABLE';
        document.getElementById('propertyPrice').value = property.price || '';
        document.getElementById('propertyArea').value = property.area || '';
        document.getElementById('bedrooms').value = property.bedrooms || '';
        document.getElementById('bathrooms').value = property.bathrooms || '';
        document.getElementById('garage').value = property.garage || '';
        document.getElementById('yearBuilt').value = property.yearBuilt || '';
        document.getElementById('address').value = property.address || '';
        document.getElementById('city').value = property.city || '';
        document.getElementById('state').value = property.state || '';
        document.getElementById('zipCode').value = property.zipCode || '';
        document.getElementById('country').value = property.country || '';
        document.getElementById('description').value = property.description || '';
        document.getElementById('virtualTour').value = property.virtualTour || '';
        
        // Set agent
        $('#agentId').val(property.agentId || '').trigger('change');
        
        // Load existing images
        propertyImages = [];
        if (property.images && property.images.length > 0) {
            for (let i = 0; i < property.images.length; i++) {
                propertyImages.push({
                    id: Date.now() + i,
                    name: `property-image-${i}.jpg`,
                    data: `${PROPERTIES_API}/get-image/${property.id}/${i}`,
                    isExisting: true
                });
            }
        }
        updateImagePreview();
        
        // Show modal
        const modal = document.getElementById('propertyModal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        console.error('Error loading property for edit:', error);
        showToast('Failed to load property for editing', 'error');
    }
}

// View property details
async function viewProperty(propertyId) {
    try {
        const response = await fetch(`${PROPERTIES_API}/get-Property-By-Id/${propertyId}`);
        if (!response.ok) throw new Error('Failed to fetch property');
        
        const property = await response.json();
        
        // Format price
        const price = property.price ? 
            `$${parseFloat(property.price).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : 
            'N/A';
        
        // Status badge
        const statusText = property.status || 'AVAILABLE';
        let statusClass = 'status-available';
        if (statusText === 'RENTED') statusClass = 'status-rented';
        if (statusText === 'SOLD') statusClass = 'status-sold';
        if (statusText === 'PENDING') statusClass = 'status-pending';
        
        // Get agent name if available
        let agentName = 'Not assigned';
        if (property.agentId) {
            try {
                const agentResponse = await fetch(`${AGENTS_API}/get-Agent-By-Id/${property.agentId}`);
                if (agentResponse.ok) {
                    const agent = await agentResponse.json();
                    agentName = agent.name || 'Unknown Agent';
                }
            } catch (agentError) {
                console.error('Error loading agent:', agentError);
            }
        }
        
        // Build property details HTML
        const detailsContent = `
            <div class="space-y-6">
                <!-- Property Images -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    ${property.images && property.images.length > 0 ? 
                        property.images.map((_, index) => `
                            <img src="${PROPERTIES_API}/get-image/${property.id}/${index}" 
                                 alt="Property image ${index + 1}" 
                                 class="w-full h-48 object-cover rounded-lg">
                        `).join('') :
                        '<div class="col-span-full text-center py-8 text-gray-500">No images available</div>'
                    }
                </div>
                
                <!-- Basic Info -->
                <div class="bg-gray-50 rounded-lg p-4">
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Basic Information</h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <p class="text-sm text-gray-600">Property Title</p>
                            <p class="font-medium">${property.title || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Property Type</p>
                            <p class="font-medium">${property.propertyType || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Price</p>
                            <p class="font-medium text-primary">${price}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Status</p>
                            <span class="status-badge ${statusClass}">${statusText}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Property Details -->
                <div class="bg-gray-50 rounded-lg p-4">
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Property Details</h4>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <p class="text-sm text-gray-600">Bedrooms</p>
                            <p class="font-medium">${property.bedrooms || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Bathrooms</p>
                            <p class="font-medium">${property.bathrooms || 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Garage</p>
                            <p class="font-medium">${property.garage || 'N/A'} spaces</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Area</p>
                            <p class="font-medium">${property.area ? property.area + ' sq ft' : 'N/A'}</p>
                        </div>
                        <div>
                            <p class="text-sm text-gray-600">Year Built</p>
                            <p class="font-medium">${property.yearBuilt || 'N/A'}</p>
                        </div>
                    </div>
                </div>
                
                <!-- Location -->
                <div class="bg-gray-50 rounded-lg p-4">
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Location</h4>
                    <div class="space-y-2">
                        <p><span class="text-gray-600">Address:</span> ${property.address || 'N/A'}</p>
                        <p><span class="text-gray-600">City:</span> ${property.city || 'N/A'}</p>
                        <p><span class="text-gray-600">State:</span> ${property.state || 'N/A'}</p>
                        <p><span class="text-gray-600">Zip Code:</span> ${property.zipCode || 'N/A'}</p>
                        <p><span class="text-gray-600">Country:</span> ${property.country || 'N/A'}</p>
                    </div>
                </div>
                
                <!-- Description -->
                <div>
                    <h4 class="font-semibold text-lg text-gray-800 mb-3">Description</h4>
                    <p class="text-gray-700">${property.description || 'No description available'}</p>
                </div>
                
                <!-- Additional Info -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="bg-gray-50 rounded-lg p-4">
                        <h4 class="font-semibold text-lg text-gray-800 mb-3">Assigned Agent</h4>
                        <p class="font-medium">${agentName}</p>
                    </div>
                    
                    ${property.virtualTour ? `
                        <div class="bg-gray-50 rounded-lg p-4">
                            <h4 class="font-semibold text-lg text-gray-800 mb-3">Virtual Tour</h4>
                            <a href="${property.virtualTour}" target="_blank" class="text-primary hover:underline">
                                View Virtual Tour <i class="fas fa-external-link-alt ml-1"></i>
                            </a>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        // Update modal content
        const content = document.getElementById('propertyDetailsContent');
        if (content) content.innerHTML = detailsContent;
        
        // Show modal
        const modal = document.getElementById('viewPropertyModal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    } catch (error) {
        console.error('Error viewing property:', error);
        showToast('Failed to load property details', 'error');
    }
}

// Handle image upload
function handleImageUpload(event) {
    const files = Array.from(event.target.files);
    
    if (files.length === 0) return;
    
    // Limit to 10 images
    if (propertyImages.length + files.length > 10) {
        showToast('Maximum 10 images allowed', 'error');
        files.splice(10 - propertyImages.length);
    }
    
    files.forEach(file => {
        if (!file.type.startsWith('image/')) {
            showToast('Please upload only image files', 'error');
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            showToast('File size should not exceed 5MB', 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            propertyImages.push({
                id: Date.now() + Math.random(),
                name: file.name,
                file: file,
                data: e.target.result
            });
            updateImagePreview();
        };
        reader.readAsDataURL(file);
    });
    
    // Reset file input
    event.target.value = '';
}

// Update image preview
function updateImagePreview() {
    const previewContainer = document.getElementById('imagePreview');
    if (!previewContainer) return;
    
    if (propertyImages.length === 0) {
        previewContainer.innerHTML = `
            <div class="col-span-full text-center py-8 text-gray-400">
                <i class="fas fa-images text-3xl mb-2 block"></i>
                <p>No images uploaded yet</p>
            </div>
        `;
        return;
    }
    
    previewContainer.innerHTML = propertyImages.map((image, index) => `
        <div class="image-preview-item">
            <img src="${image.data}" alt="${image.name}">
            <div class="remove-image-btn" onclick="removeImage(${index})">
                <i class="fas fa-times"></i>
            </div>
            ${image.isExisting ? '<div class="absolute top-5 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded">Existing</div>' : ''}
        </div>
    `).join('');
}

// Remove image from preview
function removeImage(index) {
    propertyImages.splice(index, 1);
    updateImagePreview();
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Validate required fields
    const title = document.getElementById('propertyTitle').value.trim();
    const price = document.getElementById('propertyPrice').value;
    
    if (!title) {
        showToast('Property title is required', 'error');
        return;
    }
    
    if (!price || parseFloat(price) <= 0) {
        showToast('Valid price is required', 'error');
        return;
    }
    
    // Check if at least one image is uploaded
    if (propertyImages.length === 0) {
        showToast('Please upload at least one property image', 'error');
        return;
    }
    
    // Prepare form data
    const formData = new FormData();
    const propertyId = document.getElementById('propertyId').value;
    
    // Add text fields
    formData.append('title', title);
    formData.append('propertyType', document.getElementById('propertyType').value);
    formData.append('status', document.getElementById('propertyStatus').value);
    formData.append('price', price);
    formData.append('area', document.getElementById('propertyArea').value);
    formData.append('bedrooms', document.getElementById('bedrooms').value);
    formData.append('bathrooms', document.getElementById('bathrooms').value);
    formData.append('garage', document.getElementById('garage').value);
    formData.append('yearBuilt', document.getElementById('yearBuilt').value);
    formData.append('address', document.getElementById('address').value);
    formData.append('city', document.getElementById('city').value);
    formData.append('state', document.getElementById('state').value);
    formData.append('zipCode', document.getElementById('zipCode').value);
    formData.append('country', document.getElementById('country').value);
    formData.append('description', document.getElementById('description').value);
    formData.append('virtualTour', document.getElementById('virtualTour').value);
    
    // Add agent ID if selected
    const agentId = $('#agentId').val();
    if (agentId) {
        formData.append('agentId', agentId);
    }
    
    // Add features
    const features = [];
    document.querySelectorAll('input[name="features"]:checked').forEach(checkbox => {
        features.push(checkbox.value);
    });
    
    const customFeatures = document.getElementById('customFeatures').value;
    if (customFeatures) {
        customFeatures.split(',').forEach(feature => {
            if (feature.trim()) features.push(feature.trim());
        });
    }
    
    if (features.length > 0) {
        formData.append('features', features.join(','));
    }
    
    // Add images (only new ones, not existing)
    propertyImages.forEach(image => {
        if (!image.isExisting && image.file) {
            formData.append('images', image.file, image.name);
        }
    });
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    try {
        let url = PROPERTIES_API;
        let method = 'POST';
        
        // If editing existing property
        if (propertyId) {
            url = `${PROPERTIES_API}/update-Property/${propertyId}`;
            method = 'PUT';
        }
        
        const response = await fetch(url, {
            method: method,
            body: formData
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Failed to save property: ${errorText}`);
        }
        
        const result = await response.json();
        
        closeModal();
        await loadProperties();
        
        showToast(`Property ${propertyId ? 'updated' : 'created'} successfully!`, 'success');
        
    } catch (error) {
        console.error('Error saving property:', error);
        showToast(`Failed to save property: ${error.message}`, 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Delete property prompt
function deletePropertyPrompt(propertyId) {
    selectedPropertyId = propertyId;
    
    const modal = document.getElementById('deleteModal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

// Confirm delete property
async function confirmDeleteProperty() {
    if (!selectedPropertyId) return;
    
    try {
        const response = await fetch(`${PROPERTIES_API}/delete-Property/${selectedPropertyId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete property');
        
        closeDeleteModal();
        await loadProperties();
        
        showToast('Property deleted successfully!', 'success');
        selectedPropertyId = null;
        
    } catch (error) {
        console.error('Error deleting property:', error);
        showToast('Failed to delete property', 'error');
    }
}

// Close modal
function closeModal() {
    const modal = document.getElementById('propertyModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close view modal
function closeViewModal() {
    const modal = document.getElementById('viewPropertyModal');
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
    selectedPropertyId = null;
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