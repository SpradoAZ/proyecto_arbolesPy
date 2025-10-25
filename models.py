from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class Task(db.Model):
    __tablename__ = 'tasks'
    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    progreso = db.Column(db.Float, default=0)
    parent_id = db.Column(db.Integer, db.ForeignKey('tasks.id'), nullable=True)

    parent = db.relationship('Task', remote_side=[id], backref='children')

    def propagate_up(self):
        """Actualiza el progreso promedio hacia los padres."""
        if self.parent:
            hijos = self.parent.children
            if hijos:
                self.parent.progreso = sum(h.progreso for h in hijos) / len(hijos)
                self.parent.propagate_up()


def init_db():
    db.create_all()

def seed_demo():
    """Carga datos iniciales si la tabla está vacía."""
    if Task.query.count() == 0:
        root = Task(nombre="Proyecto Principal", progreso=50)
        sub1 = Task(nombre="Diseño", progreso=100, parent=root)
        sub2 = Task(nombre="Desarrollo", progreso=0, parent=root)
        db.session.add_all([root, sub1, sub2])
        db.session.commit()

# ------------------------------
# CLASE NODE PARA ÁRBOLES REALES
# ------------------------------

class Node:
    def __init__(self, id, name, progress, parent_id=None):
        self.id = id
        self.name = name
        self.progress = progress
        self.parent_id = parent_id
        self.children = []

    def add_child(self, child_node):
        self.children.append(child_node)

    def compute_progress(self):
        """Recalcula el promedio basado en los hijos."""
        if not self.children:
            return self.progress
        total = sum(child.compute_progress() for child in self.children)
        self.progress = total / len(self.children)
        return self.progress

    def to_dict(self):
        """Convierte el árbol en un diccionario anidado para el frontend."""
        return {
            "id": self.id,
            "name": self.name,
            "progress": round(self.progress, 1),
            "children": [child.to_dict() for child in self.children]
        }
