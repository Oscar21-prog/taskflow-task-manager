import { Router } from 'express'
import {
  createTaskController,
  deleteTaskController,
  getTaskController,
  listTasksController,
  getTaskStatsController,
  updateTaskController,
} from '../controllers/task.controller.js'
import { requireUser } from '../middleware/require-user.js'

const taskRouter = Router()

taskRouter.use(requireUser)

taskRouter.get('/', listTasksController)
taskRouter.get('/stats', getTaskStatsController)
taskRouter.get('/:id', getTaskController)
taskRouter.post('/', createTaskController)
taskRouter.patch('/:id', updateTaskController)
taskRouter.delete('/:id', deleteTaskController)

export default taskRouter
