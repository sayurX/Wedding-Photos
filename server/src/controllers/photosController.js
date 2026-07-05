// Curated premium initial photos to bootstrap the gallery
let photos = [
  {
    id: '1',
    title: 'Warm Sunset Couple',
    category: 'Portrait',
    url: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 5).toISOString() // 5 days ago
  },
  {
    id: '2',
    title: 'The Eternal Rings',
    category: 'Details',
    url: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 4).toISOString() // 4 days ago
  },
  {
    id: '3',
    title: 'Sparklers Celebration',
    category: 'Reception',
    url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString() // 3 days ago
  },
  {
    id: '4',
    title: 'The Elegant Bride',
    category: 'Portrait',
    url: 'https://images.unsplash.com/photo-1549417229-aa67d3263c09?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString() // 2 days ago
  },
  {
    id: '5',
    title: 'Groom Preparation',
    category: 'Portrait',
    url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date(Date.now() - 3600000 * 24 * 1).toISOString() // 1 day ago
  },
  {
    id: '6',
    title: 'Reception Dinner Decor',
    category: 'Details',
    url: 'https://images.unsplash.com/photo-1519225495810-7512c696505a?auto=format&fit=crop&w=800&q=80',
    createdAt: new Date().toISOString()
  }
];

// @desc    Get all photos
// @route   GET /api/photos
export const getPhotos = (req, res) => {
  try {
    // Return photos sorted by newest first
    const sortedPhotos = [...photos].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.status(200).json(sortedPhotos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// @desc    Upload a new photo
// @route   POST /api/photos/upload
export const uploadPhoto = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image file.' });
    }

    const { title, category } = req.body;
    
    // Construct the static URL for the uploaded photo
    const serverUrl = `${req.protocol}://${req.get('host')}`;
    const fileUrl = `${serverUrl}/uploads/${req.file.filename}`;

    const newPhoto = {
      id: Date.now().toString(),
      title: title || 'Untitled Moment',
      category: category || 'General',
      url: fileUrl,
      createdAt: new Date().toISOString()
    };

    photos.push(newPhoto);

    res.status(201).json({
      message: 'Photo uploaded successfully!',
      photo: newPhoto
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
