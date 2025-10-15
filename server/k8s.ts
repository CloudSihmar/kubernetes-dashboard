// Kubernetes API integration
import crypto from "crypto";

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const ALGORITHM = 'aes-256-gcm';

// Encrypt Bearer token
export function encryptToken(token: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.slice(0, 64), 'hex'), iv);
  
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

// Decrypt Bearer token
export function decryptToken(encryptedToken: string): string {
  const parts = encryptedToken.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted token format');
  }
  
  const [ivHex, authTagHex, encrypted] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.slice(0, 64), 'hex'), iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}

// Fetch cluster metrics from Kubernetes API
export async function fetchClusterMetrics(url: string, bearerToken: string) {
  try {
    const decryptedToken = decryptToken(bearerToken);
    
    // Fetch nodes
    const nodesResponse = await fetch(`${url}/api/v1/nodes`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    // Fetch pods
    const podsResponse = await fetch(`${url}/api/v1/pods`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    // Fetch deployments
    const deploymentsResponse = await fetch(`${url}/apis/apps/v1/deployments`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    // Fetch services
    const servicesResponse = await fetch(`${url}/api/v1/services`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    // Fetch namespaces
    const namespacesResponse = await fetch(`${url}/api/v1/namespaces`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    const [nodes, pods, deployments, services, namespaces] = await Promise.all([
      nodesResponse.ok ? nodesResponse.json() : { items: [] },
      podsResponse.ok ? podsResponse.json() : { items: [] },
      deploymentsResponse.ok ? deploymentsResponse.json() : { items: [] },
      servicesResponse.ok ? servicesResponse.json() : { items: [] },
      namespacesResponse.ok ? namespacesResponse.json() : { items: [] },
    ]);

    // Process metrics
    const nodeMetrics = {
      total: nodes.items?.length || 0,
      ready: nodes.items?.filter((n: any) => 
        n.status?.conditions?.find((c: any) => c.type === 'Ready' && c.status === 'True')
      ).length || 0,
      notReady: nodes.items?.filter((n: any) => 
        !n.status?.conditions?.find((c: any) => c.type === 'Ready' && c.status === 'True')
      ).length || 0,
    };

    const podMetrics = {
      total: pods.items?.length || 0,
      running: pods.items?.filter((p: any) => p.status?.phase === 'Running').length || 0,
      pending: pods.items?.filter((p: any) => p.status?.phase === 'Pending').length || 0,
      failed: pods.items?.filter((p: any) => p.status?.phase === 'Failed').length || 0,
    };

    const deploymentMetrics = {
      total: deployments.items?.length || 0,
      available: deployments.items?.filter((d: any) => 
        d.status?.availableReplicas === d.status?.replicas
      ).length || 0,
    };

    const serviceMetrics = {
      total: services.items?.length || 0,
    };

    const namespaceList = namespaces.items?.map((ns: any) => ns.metadata?.name).filter(Boolean) || [];

    return {
      nodes: nodeMetrics,
      pods: podMetrics,
      deployments: deploymentMetrics,
      services: serviceMetrics,
      namespaces: namespaceList,
    };
  } catch (error) {
    console.error('Error fetching cluster metrics:', error);
    throw error;
  }
}

// Test cluster connection
export async function testClusterConnection(url: string, bearerToken: string): Promise<boolean> {
  try {
    const decryptedToken = decryptToken(bearerToken);
    
    const response = await fetch(`${url}/api/v1/namespaces`, {
      headers: {
        'Authorization': `Bearer ${decryptedToken}`,
        'Accept': 'application/json',
      },
    });

    return response.ok;
  } catch (error) {
    console.error('Error testing cluster connection:', error);
    return false;
  }
}
