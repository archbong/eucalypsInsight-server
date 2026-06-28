export class BaseService {
    protected organizationId: string;

    constructor(organizationId: string) {
        this.organizationId = organizationId;
    }
}