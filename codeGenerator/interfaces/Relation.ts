interface Relation{
    from:string,
    to:string,
    key:string,
    type:"OneToOne" | "OneToMany" | "ManyToMany"
}
export default Relation;
export const relationTypes = ["OneToOne", "OneToMany", "ManyToMany"];