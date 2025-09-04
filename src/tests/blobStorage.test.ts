import * as fs from 'fs';
import * as path from 'path';
import {
    createContainer,
    listContainers,
    uploadBlob,
    listBlobs,
    deleteBlob
} from '../src/blobStorage';

describe('Blob Storage con Azurite - Tests de Integración', () => {
    const testContainerName = 'test-container';
    const testFileName = 'test-file.txt';
    const testFilePath = path.join(__dirname, testFileName);
    const testFileContent = 'Este es un archivo de prueba para Azurite';

    beforeAll(async () => {
        // Crear archivo de prueba
        fs.writeFileSync(testFilePath, testFileContent);
    });

    afterAll(async () => {
        // Limpiar archivo de prueba
        if (fs.existsSync(testFilePath)) {
            fs.unlinkSync(testFilePath);
        }
    });

    describe('Operaciones con Contenedores', () => {
        test('debe crear un contenedor nuevo', async () => {
            await createContainer(testContainerName);
            const containers = await listContainers();
            expect(containers).toContain(testContainerName);
        });

        test('debe listar todos los contenedores', async () => {
            // Crear contenedores adicionales
            await createContainer('container-1');
            await createContainer('container-2');
            
            const containers = await listContainers();
            expect(containers.length).toBeGreaterThanOrEqual(3);
            expect(containers).toContain(testContainerName);
            expect(containers).toContain('container-1');
            expect(containers).toContain('container-2');
        });

        test('debe manejar la creación de contenedores duplicados sin error', async () => {
            await expect(createContainer(testContainerName)).resolves.not.toThrow();
        });
    });

    describe('Operaciones con Blobs', () => {
        beforeEach(async () => {
            // Asegurar que el contenedor existe
            await createContainer(testContainerName);
        });

        test('debe subir un blob al contenedor', async () => {
            await uploadBlob(testContainerName, 'uploaded-file.txt', testFilePath);
            const blobs = await listBlobs(testContainerName);
            expect(blobs).toContain('uploaded-file.txt');
        });

        test('debe listar todos los blobs en un contenedor', async () => {
            // Subir múltiples archivos
            await uploadBlob(testContainerName, 'file1.txt', testFilePath);
            await uploadBlob(testContainerName, 'file2.txt', testFilePath);
            await uploadBlob(testContainerName, 'file3.txt', testFilePath);

            const blobs = await listBlobs(testContainerName);
            expect(blobs.length).toBeGreaterThanOrEqual(3);
            expect(blobs).toContain('file1.txt');
            expect(blobs).toContain('file2.txt');
            expect(blobs).toContain('file3.txt');
        });

        test('debe eliminar un blob específico', async () => {
            const blobToDelete = 'file-to-delete.txt';
            
            // Subir el archivo
            await uploadBlob(testContainerName, blobToDelete, testFilePath);
            let blobs = await listBlobs(testContainerName);
            expect(blobs).toContain(blobToDelete);

            // Eliminar el archivo
            await deleteBlob(testContainerName, blobToDelete);
            blobs = await listBlobs(testContainerName);
            expect(blobs).not.toContain(blobToDelete);
        });

        test('debe manejar la eliminación de blobs inexistentes', async () => {
            await expect(deleteBlob(testContainerName, 'non-existent-file.txt'))
                .rejects.toThrow();
        });
    });

    describe('Casos de Error', () => {
        test('debe lanzar error al intentar subir a un contenedor inexistente', async () => {
            await expect(uploadBlob('non-existent-container', 'file.txt', testFilePath))
                .rejects.toThrow();
        });

        test('debe lanzar error al intentar subir un archivo inexistente', async () => {
            await expect(uploadBlob(testContainerName, 'file.txt', '/path/to/non/existent/file.txt'))
                .rejects.toThrow();
        });

        test('debe devolver array vacío al listar blobs de contenedor vacío', async () => {
            const emptyContainer = 'empty-container';
            await createContainer(emptyContainer);
            const blobs = await listBlobs(emptyContainer);
            expect(blobs).toEqual([]);
        });
    });

    describe('Operaciones con nombres especiales', () => {
        test('debe manejar nombres de contenedores con guiones', async () => {
            const containerWithDashes = 'my-special-container';
            await createContainer(containerWithDashes);
            const containers = await listContainers();
            expect(containers).toContain(containerWithDashes);
        });

        test('debe manejar nombres de blobs con rutas', async () => {
            const blobWithPath = 'folder/subfolder/file.txt';
            await uploadBlob(testContainerName, blobWithPath, testFilePath);
            const blobs = await listBlobs(testContainerName);
            expect(blobs).toContain(blobWithPath);
        });
    });
});