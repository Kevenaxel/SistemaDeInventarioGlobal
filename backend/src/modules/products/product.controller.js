import * as productService from './product.service.js'

export const getProducts = async (req, res) => {
  try {
    const companyId = req.user.companyId
    const { search } = req.query
    const products = await productService.getProducts(companyId, search)
    res.json(products)
  } catch (error) {
    res.status(500).json({ error: 'Error al consultar productos' })
  }
}

export const createProduct = async (req, res) => {
  try {
    const companyId = req.user.companyId
    const product = await productService.createProduct(companyId, req.body)
    res.status(201).json(product)
  } catch (error) {
    res.status(400).json({ error: error.message || 'Error al guardar producto' })
  }
}