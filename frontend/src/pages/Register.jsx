import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InputText } from 'primereact/inputtext';
import PasswordInput from '../components/PasswordInput.jsx';
import { Checkbox } from 'primereact/checkbox';
import { Button } from 'primereact/button';
import { SelectButton } from 'primereact/selectbutton';
import { Toast } from 'primereact/toast';
import AuthLayout from '../components/AuthLayout.jsx';
import { loginRequest, registerRequest } from '../lib/api.js';
import { loginUser, saveAuth } from '../lib/storage.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const roles = [
    { label: 'Študent', value: 'student', icon: 'pi pi-graduation-cap' },
    { label: 'Učiteľ', value: 'teacher', icon: 'pi pi-briefcase' },
];

const roleTemplate = (opt) => (
    <span className="role-opt"><i className={opt.icon} /> {opt.label}</span>
);

export default function Register() {
    const navigate = useNavigate();
    const toast = useRef(null);
    const [form, setForm] = useState({ name: '', surname: '', email: '', password: '', confirm: '' });
    const [role, setRole] = useState('student');
    const [terms, setTerms] = useState(false);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    const validate = () => {
        const e = {};
        if (!form.name.trim()) e.name = 'Zadaj meno.';
        if (!form.surname.trim()) e.surname = 'Zadaj priezvisko.';
        if (!form.email) e.email = 'Zadaj e-mail.';
        else if (!EMAIL_RE.test(form.email)) e.email = 'E-mail nemá správny tvar.';
        if (form.password.length < 8) e.password = 'Heslo musí mať aspoň 8 znakov.';
        if (form.confirm !== form.password) e.confirm = 'Heslá sa nezhodujú.';
        if (!terms) e.terms = 'Na pokračovanie je potrebný súhlas.';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const onSubmit = async (ev) => {
        ev.preventDefault();
        if (!validate()) return;
        setLoading(true);

        try {
            await registerRequest(form.name.trim(), form.surname.trim(), form.email.trim(), form.password);
            const auth = await loginRequest(form.email.trim(), form.password);
            saveAuth(auth.token, auth.expiresIn);
            loginUser(form.email);
            navigate('/app', { state: { welcome: true, newUser: true } });
        } catch (error) {
            toast.current?.show({
                severity: 'error',
                summary: 'Registrácia zlyhala',
                detail: error.message,
                life: 3500,
            });
        } finally {
            setLoading(false);
        }
    };

    const err = (key) =>
        errors[key] && <small className="field__error"><i className="pi pi-exclamation-circle" /> {errors[key]}</small>;

    return (
        <AuthLayout title="Vytvor si účet" subtitle="Začni sa učiť múdrejšie. Zaberie to menej ako minútu.">
            <Toast ref={toast} position="top-center" />

            <form onSubmit={onSubmit} noValidate className="form">
                {/* <div className="field">
                    <label>Som</label>
                    <SelectButton
                        value={role}
                        onChange={(e) => e.value && setRole(e.value)}
                        options={roles}
                        itemTemplate={roleTemplate}
                        className="role-select"
                    />
                </div>*/}

                <div className="field">
                    <label htmlFor="name">Meno</label>
                    <span className="sf-input">
                        <i className="pi pi-user sf-input__icon" />
                        <InputText id="name" autoComplete="given-name" placeholder="Jana" value={form.name}
                                   onChange={set('name')} invalid={!!errors.name} className="w-full" />
                    </span>
                    {err('name')}
                </div>

                <div className="field">
                    <label htmlFor="surname">Priezvisko</label>
                    <span className="sf-input">
                        <i className="pi pi-user sf-input__icon" />
                        <InputText id="surname" autoComplete="family-name" placeholder="Nováková" value={form.surname}
                                   onChange={set('surname')} invalid={!!errors.surname} className="w-full" />
                    </span>
                    {err('surname')}
                </div>

                <div className="field">
                    <label htmlFor="reg-email">E-mail</label>
                    <span className="sf-input">
                        <i className="pi pi-envelope sf-input__icon" />
                        <InputText id="reg-email" type="email" autoComplete="email" placeholder="meno@student.tuke.sk"
                                   value={form.email} onChange={set('email')} invalid={!!errors.email} className="w-full" />
                    </span>
                    {err('email')}
                </div>

                <div className="field">
                    <label htmlFor="reg-password">Heslo</label>
                    <PasswordInput
                        id="reg-password"
                        value={form.password}
                        onChange={set('password')}
                        placeholder="Aspoň 8 znakov"
                        autoComplete="new-password"
                        invalid={!!errors.password}
                    />
                    {err('password')}
                </div>

                <div className="field">
                    <label htmlFor="reg-confirm">Zopakuj heslo</label>
                    <PasswordInput
                        id="reg-confirm"
                        value={form.confirm}
                        onChange={set('confirm')}
                        placeholder="Rovnaké heslo ešte raz"
                        autoComplete="new-password"
                        invalid={!!errors.confirm}
                    />
                    {err('confirm')}
                </div>

                <div className="checkbox-row">
                    <Checkbox inputId="terms" checked={terms} onChange={(e) => setTerms(e.checked)} invalid={!!errors.terms} />
                    <label htmlFor="terms">Súhlasím s podmienkami používania a spracovaním údajov</label>
                </div>
                {err('terms')}

                <Button
                    type="submit"
                    label="Vytvoriť účet"
                    icon="pi pi-user-plus"
                    loading={loading}
                    className="w-full btn-primary"
                    size="large"
                />
            </form>

            <p className="auth__switch">
                Už máš účet? <Link to="/prihlasenie">Prihlás sa</Link>
            </p>
            <Link to="/" className="back-link"><i className="pi pi-arrow-left" /> Späť na úvod</Link>
        </AuthLayout>
    );
}
