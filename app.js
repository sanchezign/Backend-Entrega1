import express from 'express';
import { promises as fs } from "fs";


// CREAR UNA APP DE EXPRESS
const app = express();
const PORT = 8080;

// PERMITIR LECTURA DE JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true}));


// RUTAS DE ARCHIVOS JSON
const PRODUCTS_FILE = "./products.json";
const CARTS_FILE = "./carts.json";

// ------------------------
// FUNCIONES AUX
// ------------------------
async function leerArchivo(path) {
    try {
        const data = await fs.readFile(path, "utf-8");
        return JSON.parse(data);
    } catch {
        return [];
    }
}

async function guardarArchivo(path, data) {
    await fs.writeFile(path, JSON.stringify(data, null, 2));
}

// ------------------------
// RUTA PRINCIPAL
// ------------------------
app.get('/', (req, res) => {
    res.send("Servidor funcionando correctamente");
});

//              PRODUCTOS

// OBTENER TODOS LOS PRODUCTOS
app.get('/api/products', async (req, res) => {
    const productos = await leerArchivo(PRODUCTS_FILE);
    res.json(productos);
});

// OBTERNER 1 PRODUCTO POR ID
app.get('/api/products/:pid', async (req, res) => {
    const productos = await leerArchivo(PRODUCTS_FILE);
    const prod = productos.find(p => p.id == req.params.pid);

    if (!prod) return res.status(404).json({ error: "Producto no encontrado" });

    res.json(prod);
});

// CREAR PRODUCTO NUEVO
app.post('/api/products', async (req, res) => {
     const { title, description, code, price, status, stock, category, thumbnails } = req.body;
   

    if (!title || !description || !code || !price || !stock || !category) {
        return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const productos = await leerArchivo(PRODUCTS_FILE);
    const newId = productos.length ? productos[productos.length - 1].id + 1 : 1;

    const nuevo = {
        id: newId,
        title,
        description,
        code,
        price,
        status: status ?? true,
        stock,
        category,
        thumbnails: thumbnails || []
    };

    productos.push(nuevo);
    await guardarArchivo(PRODUCTS_FILE, productos);

    res.status(201).json({ mensaje: "Producto creado", producto: nuevo });
});

// MODIFICAR PRODUCTO
app.put('/api/products/:pid', async (req, res) => {
    const productos = await leerArchivo(PRODUCTS_FILE);
    const index = productos.findIndex(p => p.id == req.params.pid);

    if (index === -1) return res.status(404).json({ error: "Producto no encontrado" });

    const updates = req.body;
    delete updates.id; // no se puede actualizar el id

    productos[index] = { ...productos[index], ...updates };
    await guardarArchivo(PRODUCTS_FILE, productos);

    res.json({ mensaje: "Producto actualizado", producto: productos[index] });
});

// ELIMINAR PRODUCTO
app.delete('/api/products/:pid', async (req, res) => {
    const productos = await leerArchivo(PRODUCTS_FILE);
    const filtrados = productos.filter(p => p.id != req.params.pid);

    await guardarArchivo(PRODUCTS_FILE, filtrados);

    res.json({ mensaje: "Producto eliminado" });
});

//               CARTS

// CREAR CARRITO NUEVO
app.post('/api/carts', async (req, res) => {
    const carritos = await leerArchivo(CARTS_FILE);

    const newId = carritos.length ? carritos[carritos.length - 1].id + 1 : 1;

    const nuevoCarrito = {
        id: newId,
        products: []
    };

    carritos.push(nuevoCarrito);
    await guardarArchivo(CARTS_FILE, carritos);

    res.status(201).json({ mensaje: "Carrito creado", carrito: nuevoCarrito });
});

// OBTENER CARRITO POR ID
app.get('/api/carts/:cid', async (req, res) => {
    const carritos = await leerArchivo(CARTS_FILE);
    const carrito = carritos.find(c => c.id == req.params.cid);

    if (!carrito) return res.status(404).json({ error: "Carrito no encontrado" });

    res.json(carrito);
});

// AGREGAR PRODUCTO AL CARRITO
app.post('/api/carts/:cid/product/:pid', async (req, res) => {
    const carritos = await leerArchivo(CARTS_FILE);
    const carrito = carritos.find(c => c.id == req.params.cid);

    if (!carrito) return res.status(404).json({ error: "Carrito no encontrado" });

    const existente = carrito.products.find(p => p.product == req.params.pid);

    if (existente) {
        existente.quantity++;
    } else {
        carrito.products.push({
            product: req.params.pid,
            quantity: 1
        });
    }

    await guardarArchivo(CARTS_FILE, carritos);

    res.json({ mensaje: "Producto agregado al carrito", carrito });
});

// SERVIDOR
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
