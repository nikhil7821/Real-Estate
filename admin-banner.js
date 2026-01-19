document.addEventListener('DOMContentLoaded', function () {
    // Base URL for the backend API
    const BASE_URL = 'http://localhost:8082/api/banners';

    // Sidebar functionality
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    const toggleSidebar = document.getElementById('toggleSidebar');
    const toggleIcon = document.getElementById('toggleIcon');
    let isCollapsed = false;

    // Desktop sidebar toggle functionality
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
    const mobileToggleSidebar = document.getElementById('mobileToggleSidebar');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const closeMobileSidebar = document.getElementById('closeMobileSidebar');
    const mobileSidebarContent = document.getElementById('mobileSidebarContent');

    if (mobileToggleSidebar) {
        mobileToggleSidebar.addEventListener('click', () => {
            sidebarOverlay.style.display = 'block';
            document.body.style.overflow = 'hidden';
            setTimeout(() => {
                mobileSidebarContent.classList.add('open');
            }, 10);
        });
    }

    if (closeMobileSidebar) {
        closeMobileSidebar.addEventListener('click', () => {
            closeMobileSidebarFunction();
        });
    }

    if (sidebarOverlay) {
        sidebarOverlay.addEventListener('click', (e) => {
            if (e.target === sidebarOverlay) {
                closeMobileSidebarFunction();
            }
        });
    }

    function closeMobileSidebarFunction() {
        mobileSidebarContent.classList.remove('open');
        document.body.style.overflow = '';
        setTimeout(() => {
            sidebarOverlay.style.display = 'none';
        }, 300);
    }

    // Handle window resize
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768) {
            sidebarOverlay.style.display = 'none';
            mobileSidebarContent.classList.remove('open');
            document.body.style.overflow = '';
            if (isCollapsed) {
                mainContent.style.marginLeft = '80px';
            } else {
                mainContent.style.marginLeft = '256px';
            }
        } else {
            mainContent.style.marginLeft = '0';
        }
    });

    // Set initial state based on screen size
    if (window.innerWidth < 768) {
        mainContent.style.marginLeft = '0';
    }

    // ============ BANNER MANAGEMENT FUNCTIONALITY ============
    let editingBannerId = null;
    let slideFiles = [];
    let banner2File = null;
    let banner3File = null;
    let banner4File = null;

    const modal = document.getElementById('bannerModal');
    const addBannerBtn = document.getElementById('addBannerBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const bannerForm = document.getElementById('bannerForm');
    const emptyState = document.getElementById('emptyState');
    const bannersTable = document.getElementById('bannersTable');
    const bannersTableBody = document.getElementById('bannersTableBody');

    // File upload areas
    const slidesUploadArea = document.getElementById('slidesUploadArea');
    const banner2UploadArea = document.getElementById('banner2UploadArea');
    const banner3UploadArea = document.getElementById('banner3UploadArea');
    const banner4UploadArea = document.getElementById('banner4UploadArea');

    const bannerFileSlidesInput = document.getElementById('bannerFileSlides');
    const bannerFileTwoInput = document.getElementById('bannerFileTwo');
    const bannerFileThreeInput = document.getElementById('bannerFileThree');
    const bannerFileFourInput = document.getElementById('bannerFileFour');

    // Upload area click handlers
    slidesUploadArea.addEventListener('click', () => bannerFileSlidesInput.click());
    banner2UploadArea.addEventListener('click', () => bannerFileTwoInput.click());
    banner3UploadArea.addEventListener('click', () => bannerFileThreeInput.click());
    banner4UploadArea.addEventListener('click', () => bannerFileFourInput.click());

    // File input change handlers
    bannerFileSlidesInput.addEventListener('change', handleSlidesUpload);
    bannerFileTwoInput.addEventListener('change', (e) => handleSingleFileUpload(e, 'banner2'));
    bannerFileThreeInput.addEventListener('change', (e) => handleSingleFileUpload(e, 'banner3'));
    bannerFileFourInput.addEventListener('change', (e) => handleSingleFileUpload(e, 'banner4'));

    // Drag and drop functionality
    setupDragAndDrop(slidesUploadArea, bannerFileSlidesInput, 'multiple');
    setupDragAndDrop(banner2UploadArea, bannerFileTwoInput);
    setupDragAndDrop(banner3UploadArea, bannerFileThreeInput);
    setupDragAndDrop(banner4UploadArea, bannerFileFourInput);

    function setupDragAndDrop(uploadArea, fileInput, type = 'single') {
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('border-primary', 'bg-blue-50');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('border-primary', 'bg-blue-50');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('border-primary', 'bg-blue-50');
            
            const files = e.dataTransfer.files;
            if (type === 'multiple') {
                handleSlidesUpload({ target: { files } });
            } else {
                const singleFile = files[0];
                if (singleFile) {
                    const fakeEvent = { target: { files: [singleFile] } };
                    if (fileInput.id === 'bannerFileTwo') {
                        handleSingleFileUpload(fakeEvent, 'banner2');
                    } else if (fileInput.id === 'bannerFileThree') {
                        handleSingleFileUpload(fakeEvent, 'banner3');
                    } else if (fileInput.id === 'bannerFileFour') {
                        handleSingleFileUpload(fakeEvent, 'banner4');
                    }
                }
            }
        });
    }

function handleSlidesUpload(e) {
    const files = Array.from(e.target.files);
    
    if (files.length === 0) return;
    
    let filesProcessed = 0;
    const totalFiles = files.length;
    
    files.forEach(file => {
        if (!file.type.startsWith('image/')) {
            alert(`"${file.name}" is not an image file. Please upload only image files (PNG, JPG, JPEG).`);
            filesProcessed++;
            checkIfAllProcessed();
            return;
        }
        
        if (file.size > 5 * 1024 * 1024) {
            alert(`"${file.name}" exceeds 5MB limit. Please upload smaller files.`);
            filesProcessed++;
            checkIfAllProcessed();
            return;
        }
        
        // Check for duplicate file names
        const isDuplicate = slideFiles.some(existingFile => 
            existingFile.name === file.name && existingFile.size === file.size
        );
        
        if (isDuplicate) {
            alert(`"${file.name}" is already in the upload list.`);
            filesProcessed++;
            checkIfAllProcessed();
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
            slideFiles.push({
                name: file.name,
                size: file.size,
                type: file.type,
                file: file, // Store the actual file for FormData
                data: event.target.result // For preview
            });
            
            filesProcessed++;
            checkIfAllProcessed();
        };
        
        reader.onerror = () => {
            alert(`Failed to read file: ${file.name}`);
            filesProcessed++;
            checkIfAllProcessed();
        };
        
        reader.readAsDataURL(file);
    });
    
    function checkIfAllProcessed() {
        if (filesProcessed === totalFiles) {
            // All files processed, now display previews
            displaySlidesPreview();
            // Clear the input so same files can be selected again
            e.target.value = '';
        }
    }
}

    function handleSingleFileUpload(e, bannerType) {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please upload only image files');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('File size should not exceed 5MB');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const fileData = {
                name: file.name,
                file: file, // Store the actual file for FormData
                data: event.target.result // For preview
            };

            if (bannerType === 'banner2') {
                banner2File = fileData;
                displaySingleBannerPreview('banner2Preview', fileData);
            } else if (bannerType === 'banner3') {
                banner3File = fileData;
                displaySingleBannerPreview('banner3Preview', fileData);
            } else if (bannerType === 'banner4') {
                banner4File = fileData;
                displaySingleBannerPreview('banner4Preview', fileData);
            }
        };
        reader.readAsDataURL(file);
    }

function displaySlidesPreview() {
    const previewContainer = document.getElementById('slidesPreview');
    
    // Clear previous previews
    previewContainer.innerHTML = '';
    
    if (slideFiles.length === 0) {
        previewContainer.innerHTML = `
            <div class="text-center py-4 text-gray-400">
                <i class="fas fa-images text-3xl mb-2"></i>
                <p>No slides uploaded</p>
            </div>
        `;
        return;
    }
    
    slideFiles.forEach((file, index) => {
        const slideDiv = document.createElement('div');
        slideDiv.className = 'slide-preview relative group';
        slideDiv.innerHTML = `
            <div class="w-32 h-20 rounded-md overflow-hidden border border-gray-300">
                <img src="${file.data}" alt="${file.name}" 
                     class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110">
            </div>
            <div class="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full 
                        flex items-center justify-center cursor-pointer hover:bg-red-600 
                        transition-colors" onclick="removeSlide(${index})">
                <i class="fas fa-times text-xs"></i>
            </div>
            <div class="mt-1 text-xs text-gray-600 truncate max-w-[128px]">${file.name}</div>
        `;
        previewContainer.appendChild(slideDiv);
    });
}

    function displaySingleBannerPreview(containerId, file) {
        const previewContainer = document.getElementById(containerId);
        previewContainer.innerHTML = `
            <div class="slide-preview">
                <img src="${file.data}" alt="${file.name}" class="w-32 h-20 object-cover">
                <div class="slide-remove-btn" onclick="removeSingleBanner('${containerId}')">
                    <i class="fas fa-times"></i>
                </div>
            </div>
        `;
    }

    // Global functions for removing files (accessible from onclick)
    window.removeSlide = function (index) {
        slideFiles.splice(index, 1);
        displaySlidesPreview();
    };

    window.removeSingleBanner = function (containerId) {
        if (containerId === 'banner2Preview') {
            banner2File = null;
            document.getElementById(containerId).innerHTML = '';
            bannerFileTwoInput.value = '';
        } else if (containerId === 'banner3Preview') {
            banner3File = null;
            document.getElementById(containerId).innerHTML = '';
            bannerFileThreeInput.value = '';
        } else if (containerId === 'banner4Preview') {
            banner4File = null;
            document.getElementById(containerId).innerHTML = '';
            bannerFileFourInput.value = '';
        }
    };

    // Modal controls
    addBannerBtn.addEventListener('click', openAddModal);
    closeModalBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });

    function openAddModal() {
        editingBannerId = null;
        document.getElementById('modalTitle').textContent = 'Add New Banner';
        document.getElementById('bannerId').value = '';
        bannerForm.reset();
        resetFileInputs();
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    async function openEditModal(bannerId) {
        try {
            const response = await fetch(`${BASE_URL}/get-Banner-By-Id/${bannerId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to fetch banner: ${errorText}`);
            }

            const banner = await response.json();
            
            if (!banner) {
                throw new Error('Banner not found');
            }

            editingBannerId = banner.id;
            document.getElementById('modalTitle').textContent = 'Edit Banner';
            document.getElementById('bannerId').value = banner.id;
            
            // Populate form fields
            document.getElementById('pageName').value = banner.pageName || '';
            document.getElementById('bannerType').value = banner.bannerType || '';
            document.getElementById('title').value = banner.title || '';
            document.getElementById('description').value = banner.description || '';
            document.getElementById('displayOrder').value = banner.displayOrder || 0;
            document.getElementById('isActive').checked = banner.isActive !== false;

            // Reset file arrays
            slideFiles = [];
            banner2File = null;
            banner3File = null;
            banner4File = null;

            // Load slide images
            if (banner.bannerFileSlides && banner.bannerFileSlides.length > 0) {
                for (let i = 0; i < banner.bannerFileSlides.length; i++) {
                    const slideUrl = `${BASE_URL}/get-Banner-Slide-Image/${banner.id}/slides/${i}`;
                    slideFiles.push({
                        name: `Slide ${i + 1}`,
                        data: slideUrl,
                        isExisting: true // Mark as existing file from backend
                    });
                }
                displaySlidesPreview();
            }

            // Load other banner images
            const loadSingleBannerImage = async (bannerField, containerId, fileVarName) => {
                if (banner[bannerField]) {
                    const imageUrl = `${BASE_URL}/get-Banner-${bannerField.replace('bannerFile', '').charAt(0).toUpperCase() + bannerField.replace('bannerFile', '').slice(1)}-Image/${banner.id}/${bannerField.toLowerCase()}`;
                    
                    try {
                        // Check if image exists
                        const testResponse = await fetch(imageUrl, { method: 'HEAD' });
                        if (testResponse.ok) {
                            if (fileVarName === 'banner2File') {
                                banner2File = { name: 'Banner Two', data: imageUrl, isExisting: true };
                                displaySingleBannerPreview(containerId, banner2File);
                            } else if (fileVarName === 'banner3File') {
                                banner3File = { name: 'Banner Three', data: imageUrl, isExisting: true };
                                displaySingleBannerPreview(containerId, banner3File);
                            } else if (fileVarName === 'banner4File') {
                                banner4File = { name: 'Banner Four', data: imageUrl, isExisting: true };
                                displaySingleBannerPreview(containerId, banner4File);
                            }
                        }
                    } catch (error) {
                        console.warn(`Could not load ${bannerField} image:`, error);
                    }
                }
            };

            await loadSingleBannerImage('bannerFileTwo', 'banner2Preview', 'banner2File');
            await loadSingleBannerImage('bannerFileThree', 'banner3Preview', 'banner3File');
            await loadSingleBannerImage('bannerFileFour', 'banner4Preview', 'banner4File');

            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        } catch (error) {
            console.error('Error fetching banner:', error);
            alert('Failed to load banner for editing: ' + error.message);
        }
    }

    function closeModal() {
        modal.classList.remove('active');
        bannerForm.reset();
        resetFileInputs();
        editingBannerId = null;
        document.body.style.overflow = '';
    }

    function resetFileInputs() {
        slideFiles = [];
        banner2File = null;
        banner3File = null;
        banner4File = null;
        document.getElementById('slidesPreview').innerHTML = '';
        document.getElementById('banner2Preview').innerHTML = '';
        document.getElementById('banner3Preview').innerHTML = '';
        document.getElementById('banner4Preview').innerHTML = '';
        bannerFileSlidesInput.value = '';
        bannerFileTwoInput.value = '';
        bannerFileThreeInput.value = '';
        bannerFileFourInput.value = '';
    }

    // Form submission
    bannerForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Basic validation
        const pageName = document.getElementById('pageName').value;
        const bannerType = document.getElementById('bannerType').value;
        const title = document.getElementById('title').value;

        if (!pageName || !bannerType || !title) {
            alert('Please fill in all required fields (Page Name, Banner Type, and Title)');
            return;
        }

        const description = document.getElementById('description').value;
        const displayOrder = parseInt(document.getElementById('displayOrder').value) || 0;
        const isActive = document.getElementById('isActive').checked;
        
        const formData = new FormData();
        formData.append('pageName', pageName);
        formData.append('bannerType', bannerType);
        formData.append('title', title);
        formData.append('description', description);
        formData.append('displayOrder', displayOrder.toString());
        formData.append('isActive', isActive.toString());

        // Append slide files (only new ones, not existing ones from edit)
        slideFiles.forEach(file => {
            if (file.file && !file.isExisting) { // Only append new files
                formData.append('bannerFileSlides', file.file, file.name);
            }
        });

        // Append other banner files (only if new or changed)
        if (banner2File && banner2File.file && !banner2File.isExisting) {
            formData.append('bannerFileTwo', banner2File.file, banner2File.name);
        }
        if (banner3File && banner3File.file && !banner3File.isExisting) {
            formData.append('bannerFileThree', banner3File.file, banner3File.name);
        }
        if (banner4File && banner4File.file && !banner4File.isExisting) {
            formData.append('bannerFileFour', banner4File.file, banner4File.name);
        }

        // Show loading state
        const submitBtn = bannerForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        submitBtn.disabled = true;

        try {
            let response;
            const url = editingBannerId ? 
                `${BASE_URL}/update-Banner/${editingBannerId}` : 
                `${BASE_URL}`;

            response = await fetch(url, {
                method: editingBannerId ? 'PUT' : 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Server error: ${response.status} - ${errorText}`);
            }

            const result = await response.json();
            console.log('Banner saved:', result);
            
            closeModal();
            await displayBanners();
            alert(`Banner ${editingBannerId ? 'updated' : 'created'} successfully!`);
        } catch (error) {
            console.error(`Error ${editingBannerId ? 'updating' : 'creating'} banner:`, error);
            alert(`Failed to ${editingBannerId ? 'update' : 'create'} banner: ${error.message}`);
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // Display banners
    async function displayBanners() {
        try {
            const response = await fetch(`${BASE_URL}/get-All-Banners`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to fetch banners: ${errorText}`);
            }

            const banners = await response.json();

            if (!banners || banners.length === 0) {
                bannersTable.classList.add('hidden');
                emptyState.classList.remove('hidden');
                return;
            }

            emptyState.classList.add('hidden');
            bannersTable.classList.remove('hidden');
            bannersTableBody.innerHTML = '';

            banners.forEach(banner => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50';
                
                const slidesCount = banner.bannerFileSlides ? banner.bannerFileSlides.length : 0;
                let slidesPreview = '<span class="text-gray-400 text-sm">No slides</span>';
                
                if (slidesCount > 0) {
                    slidesPreview = `
                        <div class="flex items-center space-x-2">
                            <span class="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">${slidesCount} slides</span>
                            ${slidesCount > 0 ? `<img src="${BASE_URL}/get-Banner-Slide-Image/${banner.id}/slides/0" class="w-10 h-10 object-cover rounded" alt="Slide 1">` : ''}
                            ${slidesCount > 1 ? `<img src="${BASE_URL}/get-Banner-Slide-Image/${banner.id}/slides/1" class="w-10 h-10 object-cover rounded" alt="Slide 2">` : ''}
                            ${slidesCount > 2 ? `<span class="text-xs text-gray-500">+${slidesCount - 2} more</span>` : ''}
                        </div>
                    `;
                }

// In displayBanners() function, use the new URL fields
row.innerHTML = `
    <td class="px-6 py-4 whitespace-nowrap">
        <div class="text-sm font-medium text-gray-900">${banner.pageName || 'N/A'}</div>
    </td>
    <td class="px-6 py-4 whitespace-nowrap">
        <div class="flex items-center space-x-2">
            <span class="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                ${banner.bannerFileSlides ? banner.bannerFileSlides.length : 0} slides
            </span>
            ${banner.bannerFileSlidesUrls && banner.bannerFileSlidesUrls.length > 0 ? 
                `<img src="${BASE_URL}${banner.bannerFileSlidesUrls[0]}" class="w-10 h-10 object-cover rounded" alt="Slide 1">` : 
                ''}
            ${banner.bannerFileSlidesUrls && banner.bannerFileSlidesUrls.length > 1 ? 
                `<img src="${BASE_URL}${banner.bannerFileSlidesUrls[1]}" class="w-10 h-10 object-cover rounded" alt="Slide 2">` : 
                ''}
        </div>
    </td>
    <td class="px-6 py-4 whitespace-nowrap">
        ${banner.bannerFileTwoUrl ? 
            `<img src="${BASE_URL}${banner.bannerFileTwoUrl}" class="w-10 h-10 object-cover rounded" alt="Banner Two">` : 
            banner.bannerFileTwo ? 
                `<img src="${BASE_URL}/get-Banner-File-Two-Image/${banner.id}/filetwo" class="w-10 h-10 object-cover rounded" alt="Banner Two">` :
                '<span class="text-gray-400 text-sm">None</span>'}
    </td>
    <td class="px-6 py-4 whitespace-nowrap">
        ${banner.bannerFileThreeUrl ? 
            `<img src="${BASE_URL}${banner.bannerFileThreeUrl}" class="w-10 h-10 object-cover rounded" alt="Banner Three">` : 
            banner.bannerFileThree ? 
                `<img src="${BASE_URL}/get-Banner-File-Three-Image/${banner.id}/filethree" class="w-10 h-10 object-cover rounded" alt="Banner Three">` :
                '<span class="text-gray-400 text-sm">None</span>'}
    </td>
    <td class="px-6 py-4 whitespace-nowrap">
        ${banner.bannerFileFourUrl ? 
            `<img src="${BASE_URL}${banner.bannerFileFourUrl}" class="w-10 h-10 object-cover rounded" alt="Banner Four">` : 
            banner.bannerFileFour ? 
                `<img src="${BASE_URL}/get-Banner-File-Four-Image/${banner.id}/filefour" class="w-10 h-10 object-cover rounded" alt="Banner Four">` :
                '<span class="text-gray-400 text-sm">None</span>'}
    </td>
    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
        <div class="flex space-x-2">
            <button onclick="editBanner('${banner.id}')" class="text-blue-600 hover:text-blue-900 transition-colors" title="Edit">
                <i class="fas fa-edit"></i>
            </button>
            <button onclick="deleteBanner('${banner.id}')" class="text-red-600 hover:text-red-900 transition-colors" title="Delete">
                <i class="fas fa-trash-alt"></i>
            </button>
            <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${banner.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                ${banner.isActive ? 'Active' : 'Inactive'}
            </span>
        </div>
    </td>
`;
                bannersTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Error displaying banners:', error);
            bannersTable.classList.add('hidden');
            emptyState.classList.remove('hidden');
            emptyState.innerHTML = `
                <i class="fas fa-exclamation-triangle text-red-300 text-6xl mb-4"></i>
                <p class="text-red-500 text-lg">Error loading banners</p>
                <p class="text-gray-400 text-sm">${error.message}</p>
            `;
        }
    }

    // Global functions for table actions
    window.editBanner = function (bannerId) {
        openEditModal(bannerId);
    };

    window.deleteBanner = async function (bannerId) {
        if (!confirm('Are you sure you want to delete this banner? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`${BASE_URL}/delete-Banner/${bannerId}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to delete banner: ${errorText}`);
            }

            alert('Banner deleted successfully!');
            await displayBanners();
        } catch (error) {
            console.error('Error deleting banner:', error);
            alert('Failed to delete banner: ' + error.message);
        }
    };

    // Initialize the page
    displayBanners();
});