const Task = require('../models/Task');
const { ApiError } = require('../middleware/errorHandler');

/**
 * @route   POST /api/v1/tasks
 * @desc    Create a new task
 * @access  Private
 */
const createTask = async (req, res) => {
  const { title, description, status, priority, dueDate } = req.body;

  const task = await Task.create({
    title,
    description,
    status,
    priority,
    userId: req.user.id,
    dueDate,
  });

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: task,
  });
};

/**
 * @route   GET /api/v1/tasks
 * @desc    Get all tasks for current user
 * @access  Private
 */
const getTasks = async (req, res) => {
  const { status, priority, page = 1, limit = 50, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const skip = (page - 1) * limit;

  // Build filter
  const filter = { userId: req.user.id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  // Build sort
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  const tasks = await Task.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit));

  const totalTasks = await Task.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      tasks,
      pagination: {
        total: totalTasks,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalTasks / limit),
      },
    },
  });
};

/**
 * @route   GET /api/v1/tasks/statistics
 * @desc    Get task statistics for current user
 * @access  Private
 */
const getStatistics = async (req, res) => {
  const userId = req.user.id;

  const stats = await Task.aggregate([
    { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(userId) } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        urgent: { $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] } },
        high: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: stats[0] || { total: 0, pending: 0, in_progress: 0, completed: 0, urgent: 0, high: 0 },
  });
};

/**
 * @route   GET /api/v1/tasks/:id
 * @desc    Get single task by ID
 * @access  Private
 */
const getTaskById = async (req, res) => {
  const { id } = req.params;

  const task = await Task.findOne({ _id: id, userId: req.user.id });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    data: task,
  });
};

/**
 * @route   PUT /api/v1/tasks/:id
 * @desc    Update a task
 * @access  Private
 */
const updateTask = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const task = await Task.findOneAndUpdate(
    { _id: id, userId: req.user.id },
    updates,
    { new: true, runValidators: true }
  );

  if (!task) {
    throw new ApiError(404, 'Task not found or you do not have permission to update it');
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: task,
  });
};

/**
 * @route   DELETE /api/v1/tasks/:id
 * @desc    Delete a task
 * @access  Private
 */
const deleteTask = async (req, res) => {
  const { id } = req.params;

  const task = await Task.findOneAndDelete({ _id: id, userId: req.user.id });

  if (!task) {
    throw new ApiError(404, 'Task not found or you do not have permission to delete it');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
};

/**
 * @route   GET /api/v1/tasks/admin/all
 * @desc    Get all tasks (admin only)
 * @access  Private/Admin
 */
const getAllTasksAdmin = async (req, res) => {
  const { status, priority, userId, page = 1, limit = 50, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  const skip = (page - 1) * limit;

  // Build filter
  const filter = {};
  if (userId) filter.userId = userId;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  // Build sort
  const sort = {};
  sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

  const tasks = await Task.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .populate('userId', 'username email');

  const totalTasks = await Task.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      tasks,
      pagination: {
        total: totalTasks,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalTasks / limit),
      },
    },
  });
};

/**
 * @route   PUT /api/v1/tasks/admin/:id
 * @desc    Update any task (admin only)
 * @access  Private/Admin
 */
const updateTaskAdmin = async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const task = await Task.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: task,
  });
};

/**
 * @route   DELETE /api/v1/tasks/admin/:id
 * @desc    Delete any task (admin only)
 * @access  Private/Admin
 */
const deleteTaskAdmin = async (req, res) => {
  const { id } = req.params;

  const task = await Task.findByIdAndDelete(id);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
};

/**
 * @route   GET /api/v1/tasks/admin/statistics
 * @desc    Get overall task statistics (admin only)
 * @access  Private/Admin
 */
const getOverallStatistics = async (req, res) => {
  const stats = await Task.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        urgent: { $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] } },
        high: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: stats[0] || { total: 0, pending: 0, in_progress: 0, completed: 0, urgent: 0, high: 0 },
  });
};

module.exports = {
  createTask,
  getTasks,
  getStatistics,
  getTaskById,
  updateTask,
  deleteTask,
  getAllTasksAdmin,
  updateTaskAdmin,
  deleteTaskAdmin,
  getOverallStatistics,
};