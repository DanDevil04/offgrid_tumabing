import styles from './offgrid-admin-login.module.css'

export function OffgridAdminLogo() {
  return (
    <div className={styles.logo} aria-label="OFFGRID">
      OFFGRID
    </div>
  )
}

export function OffgridAdminLogin() {
  return (
    <div className={styles.scope}>
      <p className={styles.eyebrow}>OFFGRID operations</p>
      <h1>Admin portal</h1>
      <p>
        Secure access for the team managing products, inventory, orders, customers, and store
        operations.
      </p>
      <div className={styles.divider} />
      <p className={styles.note}>
        Sign in with your OFFGRID staff credentials. Access is restricted to authorized personnel.
      </p>
    </div>
  )
}
