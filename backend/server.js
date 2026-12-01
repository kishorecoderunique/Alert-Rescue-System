require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');
const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Server } = require('socket.io');

const RescuerRequest = require('./models/RescuerRequest');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// ============================================
// MONGODB ATLAS CONNECTION
// ============================================

async function connectDatabase() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in backend/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log('MongoDB Atlas Connected Successfully!');
  } catch (error) {
    console.error('MongoDB Connection Failed:', error.message);
    throw error;
  }
}

// ============================================
// IN-MEMORY STORAGE
// ============================================

const sosData = [];

const rescuers = [
  { id: 'rescuer_1', name: 'Rescuer One', phone: '555-0101' },
  { id: 'rescuer_2', name: 'Rescuer Two', phone: '555-0102' }
];

const rescuerLocations = {};

// ============================================
// RESCUER AVAILABILITY HELPER
// ============================================

function hasActiveAssignments(rescuerId) {
  return sosData.some((entry) =>
    (entry.assignedRescuer === rescuerId ||
      entry.assignedTo === rescuerId) &&
    String(entry.status || '').toUpperCase() !== 'RESOLVED'
  );
}

function updateRescuerAvailability(rescuerId) {
  const location = rescuerLocations[rescuerId];

  if (!location) return;

  const newStatus = hasActiveAssignments(rescuerId)
    ? 'BUSY'
    : 'ONLINE';

  location.status = newStatus;
  location.timestamp = new Date().toISOString();

  io.emit('rescuerLocationUpdate', location);

  console.log(`Rescuer ${rescuerId} status updated: ${newStatus}`);
}

// ============================================
// ENCRYPTION
// ============================================

const SHARED_SECRET_KEY = 'sos-backend-secret-key-2026-strong';

function deriveAesKey(secret) {
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptAES256(plainText) {
  const iv = crypto.randomBytes(16);
  const key = deriveAesKey(SHARED_SECRET_KEY);

  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(String(plainText), 'utf8'),
    cipher.final()
  ]);

  return Buffer.concat([iv, encrypted]).toString('base64');
}

function decryptAES256(encryptedText) {
  const data = Buffer.from(encryptedText, 'base64');

  if (data.length <= 16) {
    throw new Error('Invalid encrypted payload');
  }

  const iv = data.slice(0, 16);
  const ciphertext = data.slice(16);
  const key = deriveAesKey(SHARED_SECRET_KEY);

  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    key,
    iv
  );

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]).toString('utf8');
}

// ============================================
// POST /rescuer/register-request
// NEW RESCUER REGISTRATION REQUEST
// ============================================

app.post('/rescuer/register-request', async (req, res) => {
  try {
    const { name, userId, phone, password } = req.body;

    if (!name || !userId || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    const cleanName = String(name).trim();
    const cleanUserId = String(userId).trim().toUpperCase();
    const cleanPhone = String(phone).trim();

    if (cleanName.length < 2 || cleanName.length > 60) {
      return res.status(400).json({
        success: false,
        message: 'Name must contain 2 to 60 characters'
      });
    }

    if (!/^[A-Z0-9_]{4,20}$/.test(cleanUserId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid User ID format'
      });
    }

    if (!/^[0-9]{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid 10-digit phone number'
      });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters'
      });
    }

    const existingRequest = await RescuerRequest.findOne({
      userId: cleanUserId
    });

    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: 'This User ID has already been registered'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const newRequest = await RescuerRequest.create({
      name: cleanName,
      userId: cleanUserId,
      phone: cleanPhone,
      passwordHash,
      status: 'PENDING'
    });

    console.log(
      `New rescuer registration request: ${cleanUserId}`
    );

    return res.status(201).json({
      success: true,
      message: 'Registration request sent successfully. Wait for Admin approval.',
      request: {
        id: newRequest._id,
        name: newRequest.name,
        userId: newRequest.userId,
        status: newRequest.status,
        requestedAt: newRequest.requestedAt
      }
    });

  } catch (error) {
    console.error('Rescuer registration error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This User ID is already registered'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Unable to submit registration request'
    });
  }
});

// ============================================
// ADMIN - RESCUER REGISTRATION REQUESTS
// ============================================

// GET all rescuer registration requests
app.get('/admin/rescuer-requests', async (req, res) => {
  try {
    const requests = await RescuerRequest.find()
      .select('-passwordHash')
      .sort({ requestedAt: -1 });

    res.json({
      success: true,
      requests
    });
  } catch (error) {
    console.error('Fetch rescuer requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch rescuer requests'
    });
  }
});

// ACCEPT a pending rescuer registration request
app.post('/admin/rescuer-requests/:id/accept', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request ID'
      });
    }

    const request = await RescuerRequest.findOneAndUpdate(
      { _id: id, status: 'PENDING' },
      { $set: { status: 'ACCEPTED' } },
      { new: true, runValidators: true }
    );

    if (!request) {
      const existing = await RescuerRequest.findById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Registration request not found'
        });
      }

      return res.status(400).json({
        success: false,
        message: `Request is already ${existing.status}`
      });
    }

    // Add the approved rescuer to the existing in-memory list.
    // The GET /rescuers route below also reloads approved users from MongoDB.
    const alreadyExists = rescuers.some(
      (rescuer) => rescuer.id === request.userId
    );

    if (!alreadyExists) {
      rescuers.push({
        id: request.userId,
        name: request.name,
        phone: request.phone
      });
    }

    console.log(`Rescuer approved: ${request.userId}`);

    return res.json({
      success: true,
      message: 'Rescuer approved successfully',
      rescuer: {
        id: request.userId,
        name: request.name,
        phone: request.phone
      }
    });
  } catch (error) {
    console.error('Accept rescuer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to approve rescuer'
    });
  }
});

// DECLINE a pending rescuer registration request
app.post('/admin/rescuer-requests/:id/decline', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request ID'
      });
    }

    const request = await RescuerRequest.findOneAndUpdate(
      { _id: id, status: 'PENDING' },
      { $set: { status: 'DECLINED' } },
      { new: true, runValidators: true }
    );

    if (!request) {
      const existing = await RescuerRequest.findById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Registration request not found'
        });
      }

      return res.status(400).json({
        success: false,
        message: `Request is already ${existing.status}`
      });
    }

    console.log(`Rescuer request declined: ${request.userId}`);

    return res.json({
      success: true,
      message: 'Rescuer request declined successfully'
    });
  } catch (error) {
    console.error('Decline rescuer error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to decline rescuer request'
    });
  }
});


// ============================================
// POST /rescuer/login
// ONLY ADMIN APPROVED RESCUERS CAN LOGIN
// ============================================

app.post('/rescuer/login', async (req, res) => {
  try {
    const userId = String(req.body.userId || '')
      .trim()
      .toUpperCase();

    const phone = String(req.body.phone || '').trim();

    if (!userId || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Please enter User ID and phone number.'
      });
    }

    const rescuer = await RescuerRequest.findOne({
      userId: userId
    });

    if (!rescuer || rescuer.phone !== phone) {
      return res.status(401).json({
        success: false,
        message: 'Invalid User ID or phone number.'
      });
    }

    if (rescuer.status === 'PENDING') {
      return res.status(403).json({
        success: false,
        message: 'Your account is waiting for Admin approval.'
      });
    }

    if (rescuer.status !== 'ACCEPTED') {
      return res.status(403).json({
        success: false,
        message: 'Your account has not been approved.'
      });
    }

    console.log(`Rescuer login successful: ${rescuer.userId}`);

    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      rescuer: {
        id: rescuer.userId,
        name: rescuer.name,
        phone: rescuer.phone
      }
    });

  } catch (error) {
    console.error('Rescuer login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to login. Please try again.'
    });
  }
});


// ============================================
// POST /sos - RECEIVE EMERGENCY SOS
// ============================================

app.post('/sos', (req, res) => {
  const {
    id,
    latitude,
    longitude,
    message,
    battery,
    timestamp,
    encryptedData
  } = req.body;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id'
    });
  }

  let sosEntry;
  let decrypted = false;

  if (encryptedData) {
    console.log('Received encrypted SOS');

    const requiredFields = [
      'latitude',
      'longitude',
      'message',
      'battery',
      'timestamp'
    ];

    for (const field of requiredFields) {
      if (
        !encryptedData[field] ||
        typeof encryptedData[field] !== 'string'
      ) {
        return res.status(400).json({
          success: false,
          error: `Missing encryptedData.${field}`
        });
      }
    }

    try {
      const decryptedLatitude = Number(
        decryptAES256(encryptedData.latitude)
      );

      const decryptedLongitude = Number(
        decryptAES256(encryptedData.longitude)
      );

      const decryptedMessage = decryptAES256(encryptedData.message);

      const decryptedBattery = Number(
        decryptAES256(encryptedData.battery)
      );

      const decryptedTimestamp = decryptAES256(
        encryptedData.timestamp
      );

      if (
        !Number.isFinite(decryptedLatitude) ||
        decryptedLatitude < -90 ||
        decryptedLatitude > 90
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted latitude'
        });
      }

      if (
        !Number.isFinite(decryptedLongitude) ||
        decryptedLongitude < -180 ||
        decryptedLongitude > 180
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted longitude'
        });
      }

      if (
        !Number.isFinite(decryptedBattery) ||
        decryptedBattery < 0 ||
        decryptedBattery > 100
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted battery'
        });
      }

      if (
        typeof decryptedMessage !== 'string' ||
        decryptedMessage.trim() === ''
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted message'
        });
      }

      if (
        typeof decryptedTimestamp !== 'string' ||
        decryptedTimestamp.trim() === ''
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid decrypted timestamp'
        });
      }

      sosEntry = {
        id,
        latitude: decryptedLatitude,
        longitude: decryptedLongitude,
        message: decryptedMessage,
        battery: decryptedBattery,
        timestamp: decryptedTimestamp
      };

      console.log('Decrypted SOS');
      decrypted = true;

    } catch (error) {
      console.error('SOS decryption error:', error);

      return res.status(400).json({
        success: false,
        error: 'Failed to decrypt encryptedData'
      });
    }

  } else {
    console.log('Received normal SOS');

    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      typeof message !== 'string' ||
      typeof battery !== 'number' ||
      typeof timestamp !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        error: 'Invalid payload format'
      });
    }

    sosEntry = {
      id,
      latitude,
      longitude,
      message,
      battery,
      timestamp
    };
  }

  sosData.push(sosEntry);

  io.emit('newSOS', sosEntry);

  res.json({
    success: true,
    decrypted,
    data: sosEntry
  });
});

// ============================================
// POST /encrypt-test
// ============================================

app.post('/encrypt-test', (req, res) => {
  const {
    id,
    latitude,
    longitude,
    message,
    battery,
    timestamp
  } = req.body;

  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid id'
    });
  }

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    typeof message !== 'string' ||
    typeof battery !== 'number' ||
    typeof timestamp !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      error: 'Invalid plain payload format'
    });
  }

  res.json({
    id,
    encryptedData: {
      latitude: encryptAES256(latitude),
      longitude: encryptAES256(longitude),
      message: encryptAES256(message),
      battery: encryptAES256(battery),
      timestamp: encryptAES256(timestamp)
    },
    metadata: {
      compression: 'ollama-keyword-compression',
      encryption: 'AES-256',
      version: '1.0'
    }
  });
});

// ============================================
// GET /sos
// ============================================

app.get('/sos', (req, res) => {
  res.json(sosData);
});

// ============================================
// GET /rescuers
// ============================================

app.get('/rescuers', async (req, res) => {
  try {
    // Load all approved rescuers from MongoDB so they remain available
    // after the backend restarts.
    const approvedRequests = await RescuerRequest.find({
      status: 'ACCEPTED'
    }).select('name userId phone');

    for (const request of approvedRequests) {
      const exists = rescuers.some(
        (rescuer) => rescuer.id === request.userId
      );

      if (!exists) {
        rescuers.push({
          id: request.userId,
          name: request.name,
          phone: request.phone
        });
      }
    }

    return res.json(rescuers);
  } catch (error) {
    console.error('Fetch rescuers error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch rescuers'
    });
  }
});

// ============================================
// POST /assign - ASSIGN RESCUER
// ============================================

app.post('/assign', (req, res) => {
  const { sosId, rescuerId } = req.body;

  if (
    typeof sosId !== 'string' ||
    typeof rescuerId !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      error: 'sosId and rescuerId are required'
    });
  }

  let sosEntry = sosData.find(
    (entry) => entry.id === sosId
  );

  if (!sosEntry) {
    const parts = sosId.split('-');

    if (parts.length >= 5 && parts[0] === 'SOS') {
      const latPart = parts[parts.length - 3];
      const lonPart = parts[parts.length - 2];

      const timestampPart = parts
        .slice(1, parts.length - 3)
        .join('-');

      sosEntry = sosData.find((entry) =>
        entry.latitude.toFixed(4) === latPart &&
        entry.longitude.toFixed(4) === lonPart &&
        entry.timestamp === timestampPart
      );
    }
  }

  if (!sosEntry) {
    return res.status(404).json({
      success: false,
      message: 'SOS alert not found'
    });
  }

  if (
    String(sosEntry.status || '').toUpperCase() === 'RESOLVED'
  ) {
    return res.status(400).json({
      success: false,
      message: 'This emergency is already resolved'
    });
  }

  const rescuerExists = rescuers.some(
    (rescuer) => rescuer.id === rescuerId
  );

  if (!rescuerExists) {
    return res.status(404).json({
      success: false,
      message: 'Rescuer not registered'
    });
  }

  sosEntry.assignedRescuer = rescuerId;
  sosEntry.status = 'ASSIGNED';

  io.emit('sosAssigned', sosEntry);

  updateRescuerAvailability(rescuerId);

  res.json({
    success: true,
    message: 'Rescuer assigned successfully',
    alert: sosEntry
  });
});

// ============================================
// POST /resolve - RESOLVE EMERGENCY
// ============================================

app.post('/resolve', (req, res) => {
  const { sosId } = req.body;

  if (typeof sosId !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'sosId is required'
    });
  }

  let sosEntry = sosData.find(
    (entry) => entry.id === sosId
  );

  if (!sosEntry) {
    const parts = sosId.split('-');

    if (parts.length >= 5 && parts[0] === 'SOS') {
      const latPart = parts[parts.length - 3];
      const lonPart = parts[parts.length - 2];

      const timestampPart = parts
        .slice(1, parts.length - 3)
        .join('-');

      sosEntry = sosData.find((entry) =>
        entry.latitude.toFixed(4) === latPart &&
        entry.longitude.toFixed(4) === lonPart &&
        entry.timestamp === timestampPart
      );
    }
  }

  if (!sosEntry) {
    return res.status(404).json({
      success: false,
      message: 'SOS alert not found'
    });
  }

  if (
    String(sosEntry.status || '').toUpperCase() === 'RESOLVED'
  ) {
    return res.json({
      success: true,
      message: 'Emergency already resolved',
      alert: sosEntry
    });
  }

  const assignedRescuerId =
    sosEntry.assignedRescuer || sosEntry.assignedTo;

  sosEntry.status = 'RESOLVED';
  sosEntry.resolvedAt = new Date().toISOString();

  const startTime = new Date(sosEntry.timestamp).getTime();
  const endTime = new Date(sosEntry.resolvedAt).getTime();

  if (
    Number.isFinite(startTime) &&
    Number.isFinite(endTime) &&
    endTime >= startTime
  ) {
    sosEntry.responseDurationSeconds = Math.floor(
      (endTime - startTime) / 1000
    );
  } else {
    sosEntry.responseDurationSeconds = null;
  }

  io.emit('sosResolved', sosEntry);

  if (assignedRescuerId) {
    updateRescuerAvailability(assignedRescuerId);
  }

  res.json({
    success: true,
    alert: sosEntry
  });
});

// ============================================
// GET /history
// ============================================

app.get('/history', (req, res) => {
  try {
    const history = sosData
      .filter(
        (entry) =>
          String(entry.status || '').toUpperCase() === 'RESOLVED'
      )
      .map((entry) => {
        const assignedId =
          entry.assignedRescuer || entry.assignedTo;

        const rescuer = rescuers.find(
          (person) => person.id === assignedId
        );

        const seconds = entry.responseDurationSeconds;

        let duration = '—';

        if (Number.isFinite(seconds)) {
          const minutes = Math.floor(seconds / 60);
          const remainingSeconds = seconds % 60;

          duration = `${minutes}m ${remainingSeconds}s`;
        }

        return {
          id: entry.id,
          alertId: entry.id,
          rescuerName: rescuer
            ? rescuer.name
            : assignedId || 'Not assigned',
          resolvedAt: entry.resolvedAt,
          duration,
          message: entry.message,
          latitude: entry.latitude,
          longitude: entry.longitude,
          status: 'RESOLVED'
        };
      });

    res.json(history);

  } catch (error) {
    console.error('History fetch error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to fetch emergency history'
    });
  }
});

// ============================================
// POST /rescuer-location
// REGISTER RESCUER + UPDATE LIVE LOCATION
// ============================================

app.post('/rescuer-location', (req, res) => {
  const {
    rescuerId,
    rescuerName,
    latitude,
    longitude,
    status,
    timestamp
  } = req.body;

  if (
    typeof rescuerId !== 'string' ||
    !rescuerId.trim() ||
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return res.status(400).json({
      success: false,
      error: 'Valid rescuerId, latitude and longitude are required'
    });
  }

  const cleanRescuerId = rescuerId.trim();
  const name = rescuerName || 'Unknown Rescuer';

  let existingRescuer = rescuers.find(
    (rescuer) => rescuer.id === cleanRescuerId
  );

  if (!existingRescuer) {
    existingRescuer = {
      id: cleanRescuerId,
      name,
      phone: ''
    };

    rescuers.push(existingRescuer);

    console.log(
      `New rescuer registered: ${cleanRescuerId} (${name})`
    );
  } else {
    existingRescuer.name = name;
  }

  const activeAssignment = hasActiveAssignments(cleanRescuerId);

  const finalStatus = activeAssignment
    ? 'BUSY'
    : (status || 'ONLINE');

  rescuerLocations[cleanRescuerId] = {
    rescuerId: cleanRescuerId,
    rescuerName: name,
    latitude,
    longitude,
    status: finalStatus,
    timestamp: timestamp || new Date().toISOString()
  };

  console.log(
    `Updated location for ${cleanRescuerId}: (${latitude}, ${longitude}) - ${finalStatus}`
  );

  io.emit(
    'rescuerLocationUpdate',
    rescuerLocations[cleanRescuerId]
  );

  res.json({
    success: true,
    message: 'Rescuer registered and location updated',
    location: rescuerLocations[cleanRescuerId]
  });
});

// ============================================
// GET /rescuer-locations
// ============================================

app.get('/rescuer-locations', (req, res) => {
  res.json(Object.values(rescuerLocations));
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(500).json({
    success: false,
    error: 'Internal Server Error'
  });
});

// ============================================
// START SERVER AFTER DATABASE CONNECTION
// ============================================

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error('Unable to start backend server.');
    process.exit(1);
  }
}

startServer();