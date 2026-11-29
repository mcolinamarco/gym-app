import pickle, numpy as np
ALLOW={('numpy.core.multiarray','_reconstruct'),('numpy','ndarray'),('numpy','dtype'),('numpy.core.multiarray','scalar'),('numpy._core.multiarray','_reconstruct'),('numpy._core.multiarray','scalar')}
class U(pickle.Unpickler):
    def find_class(self, m, n):
        if (m,n) in ALLOW: return super().find_class(m,n)
        raise pickle.UnpicklingError(f'blocked {m}.{n}')
def load(p):
    with open(p,'rb') as f: return U(f,encoding='latin1').load()
