import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InputText } from 'primereact/inputtext';
import PasswordInput from '../components/PasswordInput.jsx';
import { Button } from 'primereact/button';
import { Divider } from 'primereact/divider';
import { Toast } from 'primereact/toast';
import AuthLayout from '../components/AuthLayout.jsx';
import { loginRequest } from '../lib/api.js';
import { loginUser, saveAuth } from '../lib/storage.js';


const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
    const navigate = useNavigate();
    const toast = useRef(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const validate = () => {
        const e = {};
        if (!email) e.email = 'Zadaj e-mail.';
        else if (!EMAIL_RE.test(email)) e.email = 'E-mail nemá správny tvar.';
        if (!password) e.password = 'Zadaj heslo.';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const onSubmit = async (ev) => {
        ev.preventDefault();
        if (!validate()) return;
        setLoading(true);

        try {
            const auth = await loginRequest(email.trim(), password);
            saveAuth(auth.token, auth.expiresIn);
            loginUser(email);
            navigate('/app', { state: { welcome: true } });
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'Prihlásenie zlyhalo',
                detail: error.message,
                life: 3500,
            });
        } finally {
            setLoading(false);
        }
    };

    const notReady = (what) =>
        toast.current?.show({ severity: 'info', summary: what, detail: 'Táto funkcia je zatiaľ len ukážka.', life: 2500 });

    return (
        <AuthLayout title="Prihlásenie" subtitle="Vitaj späť! Pokračuj tam, kde si skončil.">
            <Toast ref={toast} position="top-center" />

            <Button
                type="button"
                label="Pokračovať cez školský účet"
                icon="pi pi-building-columns"
                outlined
                className="w-full social-btn"
                onClick={() => notReady('Školský účet')}
            />
            <Divider align="center"><span className="divider-text">alebo e-mailom</span></Divider>

            <form onSubmit={onSubmit} noValidate className="form">
                <div className="field">
                    <label htmlFor="email">E-mail</label>
                    <span className="sf-input">
            <i className="pi pi-envelope sf-input__icon" />
            <InputText
                id="email"
                type="email"
                autoComplete="email"
                placeholder="meno@student.tuke.sk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                invalid={!!errors.email}
                className="w-full"
            />
          </span>
                    {errors.email && <small className="field__error"><i className="pi pi-exclamation-circle" /> {errors.email}</small>}
                </div>

                <div className="field">
                    <div className="row-between">
                        <label htmlFor="password">Heslo</label>
                        <button type="button" className="link-btn" onClick={() => notReady('Obnova hesla')}>
                            Zabudol si heslo?
                        </button>
                    </div>
                    <PasswordInput
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tvoje heslo"
                        autoComplete="current-password"
                        invalid={!!errors.password}
                    />
                    {errors.password && <small className="field__error"><i className="pi pi-exclamation-circle" /> {errors.password}</small>}
                </div>

                <Button
                    type="submit"
                    label="Prihlásiť sa"
                    icon="pi pi-sign-in"
                    loading={loading}
                    className="w-full btn-primary"
                    size="large"
                />
            </form>

            <p className="auth__switch">
                Ešte nemáš účet? <Link to="/registracia">Zaregistruj sa</Link>
            </p>
            <Link to="/" className="back-link"><i className="pi pi-arrow-left" /> Späť na úvod</Link>
        </AuthLayout>
    );
}
