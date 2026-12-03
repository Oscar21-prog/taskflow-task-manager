import { Router } from 'express'
import {
  createCategoryController,
  listCategoriesController,
  updateCategoryController,
  deleteCategoryController,
} from '../controllers/category.controller.js'
import { requireUser } from '../middleware/require-user.js'

const categoryRouter = Router()

categoryRouter.use(requireUser)
categoryRouter.get('/', listCategoriesController)
categoryRouter.post('/', createCategoryController)
categoryRouter.patch('/:id', updateCategoryController)
categoryRouter.delete('/:id', deleteCategoryController)

export default categoryRouter
