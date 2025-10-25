from flask import Flask, jsonify, request, render_template
from models import db, Task, Node, init_db, seed_demo

app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

# Inicializa la BD
with app.app_context():
    init_db()
    seed_demo()

# =====================================
# FUNCIÓN: CONVERTIR BD A ÁRBOL DE NODEs
# =====================================
def build_tree_from_db():
    tasks = Task.query.all()
    nodes = {t.id: Node(t.id, t.nombre, t.progreso, t.parent_id) for t in tasks}

    root_nodes = []
    for node in nodes.values():
        if node.parent_id:
            nodes[node.parent_id].add_child(node)
        else:
            root_nodes.append(node)

    return root_nodes  # lista de raíces


@app.route('/')
def index():
    return render_template('index.html')


# ===============================
# RUTA: Obtener árbol completo
# ===============================
@app.route('/tasks', methods=['GET'])
def get_tasks():
    roots = build_tree_from_db()
    tree = [r.to_dict() for r in roots]
    return jsonify(tree)


# ===============================
# RUTA: Agregar nueva tarea
# ===============================
@app.route('/tasks/add', methods=['POST'])
def add_task():
    data = request.json
    name = data.get('name')
    parent_id = data.get('parent_id')
    progress = float(data.get('progress', 0))

    if not name:
        return jsonify({"ok": False, "error": "El nombre es obligatorio"}), 400

    task = Task(nombre=name, progreso=progress)
    if parent_id:
        task.parent_id = int(parent_id)

    db.session.add(task)
    db.session.commit()

    # Propagar progreso si hay padre
    if parent_id:
        task.propagate_up()
        db.session.commit()

    return jsonify({"ok": True, "id": task.id})


# ===============================
# RUTA: Actualizar tarea
# ===============================
@app.route('/tasks/update/<int:id>', methods=['POST'])
def update_task(id):
    task = Task.query.get(id)
    if not task:
        return jsonify({"ok": False, "error": "Tarea no encontrada"}), 404

    data = request.json
    if "name" in data:
        task.nombre = data["name"]
    if "progress" in data:
        task.progreso = float(data["progress"])
        task.propagate_up()

    db.session.commit()
    return jsonify({"ok": True})


# ===============================
# RUTA: Eliminar tarea
# ===============================
@app.route('/tasks/delete/<int:id>', methods=['POST'])
def delete_task(id):
    task = Task.query.get(id)
    if not task:
        return jsonify({"ok": False, "error": "No encontrada"}), 404

    def delete_recursive(t):
        for child in list(t.children):
            delete_recursive(child)
        db.session.delete(t)

    delete_recursive(task)
    db.session.commit()
    return jsonify({"ok": True})


if __name__ == '__main__':
    app.run(debug=True)
