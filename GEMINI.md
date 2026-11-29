# GEOMETOR • `model` (`geometor/model`)

Core exact symbolic geometry kernel for **GEOMETOR** (`src/geometor/model/`), grounded 100% in SymPy over $\mathbb{Q}$, $\mathbb{Q}(\sqrt{d})$, $\mathbb{Q}(\phi)$, and closed-form radical towers.

## Architectural Mandates

- **Zero Floating-Point Contamination**: Never inject `float` or `sp.Float` into `Model`, never bypass `Model.__setitem__` validation via `super(Model, model).__setitem__`, and never pass raw fractional `sp.Pow` atoms directly to `algebraic_field`.
- **Mixin Architecture** (reference implementation for `geometor/STANDARDS.md`): `Model` composes modular mixins (`points.py`, `lines.py`, `circles.py`, `segments.py`, `polygons.py`, `wedges.py`, `sections.py`, `chains.py`, `intersections.py`, `delete.py`, `reports.py`, `serialize.py`).
- **Targeted DAGs & Constructive Proofs**: Prefer `Model(..., auto_intersect=False)` + explicit `model.intersect(...)` + `model.subconstruction(...)`, structured with `@proposition` (`Given` → `Construct` → `Demonstrate` in `proof.py`) and Rational Trigonometry invariants (`invariants.py`: `quadrance`, `spread`, `cross_ratio`).

## Key Modules (`src/geometor/model/`)

- `model.py` & `element.py`: `Model` container, `Element` metadata (IDs, classes, labels, ancestry), validation, and `subconstruction`.
- `points.py`, `lines.py`, `circles.py`, `segments.py`, `polygons.py`, `wedges.py`: Geometric primitive constructors.
- `intersections.py`: Closed-form symbolic line-line, line-circle, and circle-circle exact intersection solvers.
- `algebra.py`, `polynomials.py`, `invariants.py`: Field extensions, radical simplification, quadrance, spread, and projective invariants.
- `proof.py`: `@proposition` decorator, `model.assert_*` checks, and `conclude`.
- `sections.py`, `chains.py`, `ancestors.py`: Golden/harmonic sections, proportional chains, and ancestral dependency DAG traversal.
- `serialize.py`, `reports.py`, `cli.py`: JSON model serialization (consumed by `geometor.explorer`), symbolic reports, and CLI.

## Verification Gates (Offline Sandbox)

```bash
uv run --no-sync pytest
ruff check src tests
publish build
```
